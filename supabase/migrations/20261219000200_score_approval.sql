-- Maç sonu skor girişi ve oyuncu onayı (canlı sayacın yerine).
-- Organizatör her oyuncunun gol/asist/kilit pasını girer, skor gollerden hesaplanır.
-- Skoru girenin dışındaki oynayan hesapların yarısından fazlası onaylayınca skor kesinleşir;
-- 24 saatlik puanlama penceresi o an açılır. Düzenleme onayları sıfırlar.

alter table public.matches
  add column score_state text not null default 'none' check (score_state in ('none', 'pending', 'confirmed')),
  add column score_version int not null default 0,
  add column score_a int,
  add column score_b int,
  add column score_submitted_at timestamptz,
  add column score_submitted_by uuid references public.profiles(id) on delete set null,
  add column score_confirmed_at timestamptz;

create table public.match_stat_lines (
  match_id uuid not null references public.matches(id) on delete cascade,
  participant_id uuid not null references public.match_participants(id) on delete cascade,
  goals int not null default 0 check (goals between 0 and 50),
  assists int not null default 0 check (assists between 0 and 50),
  key_passes int not null default 0 check (key_passes between 0 and 50),
  primary key (match_id, participant_id)
);

create table public.score_approvals (
  match_id uuid not null references public.matches(id) on delete cascade,
  participant_id uuid not null references public.match_participants(id) on delete cascade,
  version int not null,
  decision text not null check (decision in ('ok', 'dispute')),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  primary key (match_id, participant_id)
);

alter table public.match_stat_lines enable row level security;
alter table public.score_approvals enable row level security;
revoke insert, update, delete on public.match_stat_lines, public.score_approvals from anon, authenticated;
create policy stat_lines_read on public.match_stat_lines for select to authenticated
  using (is_group_member((select group_id from matches where id = match_id)));
create policy approvals_read on public.score_approvals for select to authenticated
  using (is_group_member((select group_id from matches where id = match_id)));
alter publication supabase_realtime add table public.score_approvals;

-- Onaylayabilecek hesap sayısı ve gereken onay: skoru girenin dışındakilerin yarısından fazlası.
create or replace function public._score_needed(p_match uuid) returns int
language sql stable security definer set search_path = public as $$
  select (count(*) / 2 + 1)::int from match_participants p join matches m on m.id = p.match_id
  where p.match_id = p_match and p.user_id is not null and p.role = 'player' and p.attendance = 'going'
    and p.user_id is distinct from m.score_submitted_by;
$$;

create or replace function public._confirm_score(p_match uuid) returns void
language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  update matches set score_state = 'confirmed', score_confirmed_at = now() where id = p_match and score_state = 'pending';
  if not found then return; end if;
  for u in select user_id from match_participants
           where match_id = p_match and user_id is not null and role = 'player' and attendance = 'going' loop
    perform _notify(u, 'rating_open', jsonb_build_object('match_id', p_match));
  end loop;
end $$;

create or replace function public._maybe_confirm(p_match uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m matches;
begin
  select * into m from matches where id = p_match;
  if m.score_state = 'pending' and (select count(*) from score_approvals
        where match_id = p_match and version = m.score_version and decision = 'ok') >= _score_needed(p_match) then
    perform _confirm_score(p_match);
  end if;
end $$;

create or replace function public.submit_score(p_match uuid, p_lines jsonb) returns public.matches
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  l jsonb;
  part match_participants;
  a int := 0;
  b int := 0;
  u uuid;
begin
  if not can_manage_match(p_match) then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into m from matches where id = p_match for update;
  if m.score_state = 'confirmed' or m.status = 'finalized' then raise exception 'score_confirmed'; end if;
  if now() < m.starts_at then raise exception 'match_not_started'; end if;

  delete from match_stat_lines where match_id = p_match;
  for l in select * from jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) loop
    select * into part from match_participants
      where id = (l->>'participant_id')::uuid and match_id = p_match and attendance = 'going'
        and role in ('player', 'guest') and team is not null;
    if not found then raise exception 'not_on_team'; end if;
    insert into match_stat_lines (match_id, participant_id, goals, assists, key_passes)
      values (p_match, part.id, coalesce((l->>'goals')::int, 0), coalesce((l->>'assists')::int, 0), coalesce((l->>'key_passes')::int, 0));
  end loop;
  if exists (select 1 from match_stat_lines s join match_participants p on p.id = s.participant_id
             where s.match_id = p_match group by p.team having sum(s.assists) > sum(s.goals)) then
    raise exception 'assists_exceed_goals';
  end if;
  select coalesce(sum(s.goals) filter (where p.team = 'A'), 0), coalesce(sum(s.goals) filter (where p.team = 'B'), 0) into a, b
    from match_stat_lines s join match_participants p on p.id = s.participant_id where s.match_id = p_match;

  delete from score_approvals where match_id = p_match;
  update matches set status = 'ended', ended_at = coalesce(ended_at, now()), teams_locked = true,
    score_state = 'pending', score_version = score_version + 1, score_a = a, score_b = b,
    score_submitted_at = now(), score_submitted_by = auth.uid()
    where id = p_match returning * into m;

  for u in select user_id from match_participants
           where match_id = p_match and user_id is not null and role = 'player' and attendance = 'going' and user_id <> auth.uid() loop
    perform _notify(u, 'score_pending', jsonb_build_object('match_id', p_match, 'score_a', a, 'score_b', b));
  end loop;
  perform _maybe_confirm(p_match);
  select * into m from matches where id = p_match;
  return m;
end $$;

create or replace function public.respond_score(p_match uuid, p_ok boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  me match_participants;
begin
  select * into m from matches where id = p_match for update;
  select * into me from match_participants
    where match_id = p_match and user_id = auth.uid() and role = 'player' and attendance = 'going';
  if not found or auth.uid() = m.score_submitted_by then raise exception 'forbidden' using errcode = '42501'; end if;
  if m.score_state <> 'pending' then raise exception 'score_not_pending'; end if;
  insert into score_approvals (match_id, participant_id, version, decision, note)
    values (p_match, me.id, m.score_version, case when p_ok then 'ok' else 'dispute' end, nullif(btrim(p_note), ''))
    on conflict (match_id, participant_id) do update
      set version = excluded.version, decision = excluded.decision, note = excluded.note, created_at = now();
  if not p_ok and m.score_submitted_by is not null then
    perform _notify(m.score_submitted_by, 'score_disputed', jsonb_build_object('match_id', p_match));
  end if;
  perform _maybe_confirm(p_match);
end $$;

revoke execute on function public.submit_score(uuid, jsonb), public.respond_score(uuid, boolean, text) from public, anon;
grant execute on function public.submit_score(uuid, jsonb), public.respond_score(uuid, boolean, text) to authenticated;
revoke execute on function public._score_needed(uuid), public._confirm_score(uuid), public._maybe_confirm(uuid) from public, anon, authenticated;

-- Puanlama/oylama penceresi artık skorun kesinleşmesinden itibaren 24 saat.
create or replace function public._in_review_window(p_match uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'ended' and score_state = 'confirmed' and now() < score_confirmed_at + interval '24 hours'
                   from matches where id = p_match), false);
$$;

create or replace function public._due_matches() returns setof uuid
language sql stable security definer set search_path = public as $$
  select id from matches where status = 'ended' and score_state = 'confirmed'
    and score_confirmed_at <= now() - interval '24 hours' order by score_confirmed_at;
$$;
revoke execute on function public._due_matches() from public, anon, authenticated;
grant execute on function public._due_matches() to service_role;

-- Zamanlanmış iş: 48 saattir itirazsız bekleyen skoru kesinleştirir (onay vermeyen ekip yüzünden takılmasın).
create or replace function public._auto_end_matches() returns int
language plpgsql security definer set search_path = public as $$
declare
  m uuid;
  n int := 0;
begin
  for m in select x.id from matches x
           where x.score_state = 'pending' and x.score_submitted_at < now() - interval '48 hours'
             and not exists (select 1 from score_approvals a where a.match_id = x.id and a.version = x.score_version and a.decision = 'dispute') loop
    perform _confirm_score(m);
    n := n + 1;
  end loop;
  -- eski canlı akıştan kalan maçlar
  for m in select id from matches where status = 'live' and now() > ends_at + interval '30 minutes' loop
    perform _end_match(m);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke execute on function public._auto_end_matches() from public, anon, authenticated;
grant execute on function public._auto_end_matches() to service_role;

-- İstatistikler maç sonu girilen satırlardan sayılır.
create or replace function public._recompute_player_stats(p_group uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  parts uuid[];
  scores numeric[];
  last numeric[];
  gmean numeric := _group_rating_mean(p_group);
begin
  select coalesce(array_agg(p.id), '{}') into parts
  from match_participants p join matches m on m.id = p.match_id
  where m.group_id = p_group and m.status = 'finalized' and p.user_id = p_user
    and p.role = 'player' and p.attendance = 'going';

  select coalesce(array_agg(s.score), '{}') into scores
  from match_player_scores s where s.participant_id = any(parts) and s.counts_for_rating and s.score is not null;

  select coalesce(array_agg(x.score), '{}') into last from (
    select s.score from match_player_scores s join matches m on m.id = s.match_id
    where s.participant_id = any(parts) and s.counts_for_rating and s.score is not null
    order by m.ended_at desc limit 5
  ) x;

  insert into player_group_stats as st (group_id, user_id, rating, rated_matches, matches, goals, assists, key_passes, mvps, last5)
  values (
    p_group, p_user,
    case when cardinality(scores) = 0 then null
         else round((3 * gmean + (select sum(v) from unnest(scores) v)) / (3 + cardinality(scores)), 2) end,
    cardinality(scores),
    cardinality(parts),
    (select coalesce(sum(l.goals), 0) from match_stat_lines l where l.participant_id = any(parts)),
    (select coalesce(sum(l.assists), 0) from match_stat_lines l where l.participant_id = any(parts)),
    (select coalesce(sum(l.key_passes), 0) from match_stat_lines l where l.participant_id = any(parts)),
    (select count(*) from match_player_scores s where s.participant_id = any(parts) and s.is_mvp),
    last
  )
  on conflict (group_id, user_id) do update set
    rating = excluded.rating, rated_matches = excluded.rated_matches, matches = excluded.matches,
    goals = excluded.goals, assists = excluded.assists, key_passes = excluded.key_passes,
    mvps = excluded.mvps, last5 = excluded.last5;
end $$;
revoke execute on function public._recompute_player_stats(uuid, uuid) from public, anon, authenticated;
