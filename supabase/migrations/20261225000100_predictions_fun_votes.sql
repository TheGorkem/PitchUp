-- Maç öncesi tahminler (kim kaç gol atar, forma golünü kim atar) ve maç sonu eğlence oyları
-- (maçın balonu, sürpriz oyuncusu, ayaksızı). Tahminler maç başlayana kadar gizli, oylar anonim.

alter table public.matches add column forma_goal_participant_id uuid references public.match_participants(id) on delete set null;

create table public.goal_predictions (
  match_id uuid not null references public.matches(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  target_participant_id uuid not null references public.match_participants(id) on delete cascade,
  goals int not null check (goals between 1 and 9),
  primary key (match_id, voter_id, target_participant_id)
);
create table public.forma_predictions (
  match_id uuid not null references public.matches(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  target_participant_id uuid not null references public.match_participants(id) on delete cascade,
  primary key (match_id, voter_id)
);
create table public.fun_votes (
  match_id uuid not null references public.matches(id) on delete cascade,
  voter_participant_id uuid not null references public.match_participants(id) on delete cascade,
  category text not null check (category in ('balon', 'surpriz', 'ayaksiz')),
  nominee_participant_id uuid not null references public.match_participants(id) on delete cascade,
  primary key (match_id, voter_participant_id, category),
  check (voter_participant_id <> nominee_participant_id)
);
alter table public.goal_predictions enable row level security;
alter table public.forma_predictions enable row level security;
alter table public.fun_votes enable row level security;
revoke all on public.goal_predictions, public.forma_predictions, public.fun_votes from anon, authenticated;

-- Maçta sahaya çıkan (gelen oyuncu ya da misafir) mı?
create or replace function public._is_playing(p_match uuid, p_participant uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from match_participants where id = p_participant and match_id = p_match
                 and attendance = 'going' and role in ('player', 'guest'));
$$;
revoke execute on function public._is_playing(uuid, uuid) from public, anon, authenticated;

create or replace function public.save_predictions(p_match uuid, p_goals jsonb, p_forma uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  k text;
  v jsonb;
begin
  if not exists (select 1 from match_participants where match_id = p_match and user_id = auth.uid() and attendance = 'going') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into m from matches where id = p_match;
  if m.status <> 'planned' or now() >= m.starts_at then raise exception 'predictions_closed'; end if;

  delete from goal_predictions where match_id = p_match and voter_id = auth.uid();
  for k, v in select * from jsonb_each(coalesce(p_goals, '{}')) loop
    if jsonb_typeof(v) <> 'number' or (v::text)::numeric not between 0 and 9 or (v::text)::numeric % 1 <> 0 then
      raise exception 'bad_value';
    end if;
    if not _is_playing(p_match, k::uuid) then raise exception 'not_rateable'; end if;
    if (v::text)::int > 0 then
      insert into goal_predictions (match_id, voter_id, target_participant_id, goals) values (p_match, auth.uid(), k::uuid, (v::text)::int);
    end if;
  end loop;

  delete from forma_predictions where match_id = p_match and voter_id = auth.uid();
  if p_forma is not null then
    if not _is_playing(p_match, p_forma) then raise exception 'not_rateable'; end if;
    insert into forma_predictions (match_id, voter_id, target_participant_id) values (p_match, auth.uid(), p_forma);
  end if;
end $$;

-- Kendi tahminim her zaman; kalabalığın tahmini maç başlayınca; puan tablosu skor kesinleşince.
create or replace function public.match_predictions(p_match uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  m matches;
  is_open boolean;
begin
  select * into m from matches where id = p_match;
  if not found or not is_group_member(m.group_id) then raise exception 'forbidden' using errcode = '42501'; end if;
  is_open := m.status = 'planned' and now() < m.starts_at;
  return jsonb_build_object(
    'open', is_open,
    'mine', jsonb_build_object(
      'goals', coalesce((select jsonb_object_agg(target_participant_id, goals) from goal_predictions
                         where match_id = p_match and voter_id = auth.uid()), '{}'),
      'forma', (select target_participant_id from forma_predictions where match_id = p_match and voter_id = auth.uid())),
    'voters', (select count(*) from (select voter_id from goal_predictions where match_id = p_match
                                     union select voter_id from forma_predictions where match_id = p_match) x),
    'crowd', case when is_open then null else jsonb_build_object(
      'goals', coalesce((select jsonb_object_agg(target_participant_id, a) from
        (select target_participant_id, round(avg(goals), 2) a from goal_predictions where match_id = p_match group by 1) g), '{}'),
      'forma', coalesce((select jsonb_object_agg(target_participant_id, n) from
        (select target_participant_id, count(*) n from forma_predictions where match_id = p_match group by 1) f), '{}')) end,
    'forma_answer', m.forma_goal_participant_id,
    'leaderboard', case when m.score_state <> 'confirmed' then null else (
      select coalesce(jsonb_agg(jsonb_build_object('user_id', voter_id, 'name', display_name, 'points', points)
                                order by points desc, display_name), '[]')
      from (
        select v.voter_id, p.display_name,
          (select count(*) from goal_predictions gp
             left join match_stat_lines s on s.match_id = gp.match_id and s.participant_id = gp.target_participant_id
             where gp.match_id = p_match and gp.voter_id = v.voter_id and coalesce(s.goals, 0) = gp.goals)
          + 3 * (select count(*) from forma_predictions fp
             where fp.match_id = p_match and fp.voter_id = v.voter_id and fp.target_participant_id = m.forma_goal_participant_id) as points
        from (select voter_id from goal_predictions where match_id = p_match
              union select voter_id from forma_predictions where match_id = p_match) v
        join profiles p on p.id = v.voter_id
      ) t) end
  );
end $$;

create or replace function public.set_forma_goal(p_match uuid, p_participant uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not can_manage_match(p_match) then raise exception 'forbidden' using errcode = '42501'; end if;
  if (select status from matches where id = p_match) not in ('ended', 'finalized') then raise exception 'match_not_ended'; end if;
  if p_participant is not null and not _is_playing(p_match, p_participant) then raise exception 'not_rateable'; end if;
  update matches set forma_goal_participant_id = p_participant where id = p_match;
end $$;

create or replace function public.submit_fun_votes(p_match uuid, p_votes jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  me match_participants;
  k text;
  v jsonb;
begin
  select * into me from match_participants
    where match_id = p_match and user_id = auth.uid() and role = 'player' and attendance = 'going';
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  if not _in_review_window(p_match) then raise exception 'rating_window_closed'; end if;
  delete from fun_votes where match_id = p_match and voter_participant_id = me.id;
  for k, v in select * from jsonb_each(coalesce(p_votes, '{}')) loop
    if k not in ('balon', 'surpriz', 'ayaksiz') then raise exception 'bad_category'; end if;
    continue when jsonb_typeof(v) = 'null';
    if (v #>> '{}')::uuid = me.id then raise exception 'self_rating'; end if;
    if not _is_playing(p_match, (v #>> '{}')::uuid) then raise exception 'not_rateable'; end if;
    insert into fun_votes (match_id, voter_participant_id, category, nominee_participant_id) values (p_match, me.id, k, (v #>> '{}')::uuid);
  end loop;
end $$;

create or replace function public.my_fun_votes(p_match uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(v.category, v.nominee_participant_id), '{}')
  from fun_votes v join match_participants p on p.id = v.voter_participant_id
  where v.match_id = p_match and p.user_id = auth.uid();
$$;

-- Maç kesinleşince her kategorinin birincisi (eşitlikte hepsi) ve oy sayısı. Maçın oyuncusu kesinleşmedeki seçimdir.
create or replace function public.match_awards(p_match uuid)
returns table (category text, nominee_participant_id uuid, votes int)
language sql stable security definer set search_path = public as $$
  with m as (select * from matches where id = p_match and status = 'finalized' and is_group_member(group_id)),
  counts as (
    select f.category, f.nominee_participant_id, count(*)::int n from fun_votes f
    where f.match_id = p_match and exists (select 1 from m) group by 1, 2
  )
  select c.category, c.nominee_participant_id, c.n from counts c
  where c.n = (select max(n) from counts c2 where c2.category = c.category)
  union all
  select 'mvp', s.participant_id, (select count(*)::int from mvp_votes v where v.match_id = p_match and v.nominee_participant_id = s.participant_id)
  from match_player_scores s where s.match_id = p_match and s.is_mvp and exists (select 1 from m);
$$;

revoke execute on function public.save_predictions(uuid, jsonb, uuid), public.match_predictions(uuid), public.set_forma_goal(uuid, uuid),
  public.submit_fun_votes(uuid, jsonb), public.my_fun_votes(uuid), public.match_awards(uuid) from public, anon;
grant execute on function public.save_predictions(uuid, jsonb, uuid), public.match_predictions(uuid), public.set_forma_goal(uuid, uuid),
  public.submit_fun_votes(uuid, jsonb), public.my_fun_votes(uuid), public.match_awards(uuid) to authenticated;

-- Güvenlik taraması: uygulamada her çağrı girişten sonra; giriş yapmamış (anon) rol hiçbir fonksiyonu çağıramaz.
revoke execute on all functions in schema public from anon;
alter default privileges in schema public revoke execute on functions from anon;
