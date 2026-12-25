-- Rezillik ve kahramanlık rozetleri, günün rezili/kurtarıcısı, bahaneler ve mahkeme.

-- ===== Rozet oyları: var olan eğlence oyları genişler =====
create or replace function public._fun_badges() returns text[]
language sql immutable set search_path = public as $$
  select array['direk', 'cigersiz', 'duvar', 'son_dakika', 'taksici',
               'hayalet', 'oksijen', 'gizli_forvet', 'wifi', 'toreira', 'dosta_korku', 'pas_grevi', 'trafik', 'hesap'];
$$;
revoke execute on function public._fun_badges() from public, anon, authenticated;

alter table public.fun_votes drop constraint fun_votes_category_check;
alter table public.fun_votes add constraint fun_votes_category_check
  check (category = any (array['balon', 'surpriz', 'ayaksiz', 'rezil', 'kurtarici'] || public._fun_badges()));
-- Günün kurtarıcısı "Direk" olabilir: aday boş kalır.
alter table public.fun_votes alter column nominee_participant_id drop not null;
alter table public.fun_votes add constraint fun_votes_nominee_check
  check (nominee_participant_id is not null or category = 'kurtarici');

create or replace function public.submit_fun_votes(p_match uuid, p_votes jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  me match_participants;
  k text;
  v jsonb;
  nominee uuid;
begin
  select * into me from match_participants
    where match_id = p_match and user_id = auth.uid() and role = 'player' and attendance = 'going';
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  if not _in_review_window(p_match) then raise exception 'rating_window_closed'; end if;
  delete from fun_votes where match_id = p_match and voter_participant_id = me.id;
  for k, v in select * from jsonb_each(coalesce(p_votes, '{}')) loop
    if not (k = any (array['balon', 'surpriz', 'ayaksiz', 'rezil', 'kurtarici'] || _fun_badges())) then raise exception 'bad_category'; end if;
    continue when jsonb_typeof(v) = 'null';
    if k = 'kurtarici' and v #>> '{}' = 'direk' then
      nominee := null;
    else
      nominee := (v #>> '{}')::uuid;
      if nominee = me.id then raise exception 'self_rating'; end if;
      if not _is_playing(p_match, nominee) then raise exception 'not_rateable'; end if;
    end if;
    insert into fun_votes (match_id, voter_participant_id, category, nominee_participant_id) values (p_match, me.id, k, nominee);
  end loop;
end $$;

create or replace function public.my_fun_votes(p_match uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(v.category, coalesce(v.nominee_participant_id::text, 'direk')), '{}')
  from fun_votes v join match_participants p on p.id = v.voter_participant_id
  where v.match_id = p_match and p.user_id = auth.uid();
$$;

-- Bir maçta her kategorinin birincileri. Yeni kategorilerde en az 2 oy gerekir: tek kişinin şakası rozet olmasın.
create or replace function public._fun_winners(p_match uuid)
returns table (category text, nominee_participant_id uuid, votes int)
language sql stable security definer set search_path = public as $$
  select category, nominee_participant_id, n from (
    select f.category, f.nominee_participant_id, count(*)::int n, rank() over (partition by f.category order by count(*) desc) r
    from fun_votes f where f.match_id = p_match group by 1, 2
  ) c
  where r = 1 and (n >= 2 or category in ('balon', 'surpriz', 'ayaksiz'));
$$;
revoke execute on function public._fun_winners(uuid) from public, anon, authenticated;

-- Aday boşsa kurtarıcı "Direk"tir.
create or replace function public.match_awards(p_match uuid)
returns table (category text, nominee_participant_id uuid, votes int)
language sql stable security definer set search_path = public as $$
  with m as (select * from matches where id = p_match and status = 'finalized' and is_group_member(group_id))
  select w.category, w.nominee_participant_id, w.votes from m, _fun_winners(m.id) w
  union all
  select 'mvp', s.participant_id, (select count(*)::int from mvp_votes v where v.match_id = p_match and v.nominee_participant_id = s.participant_id)
  from match_player_scores s where s.match_id = p_match and s.is_mvp and exists (select 1 from m);
$$;

-- Rozet koleksiyonu: oyuncunun gruptaki kesinleşmiş maçlardan topladıkları.
create or replace function public.badge_collection(p_group uuid, p_user uuid)
returns table (badge text, times int)
language sql stable security definer set search_path = public as $$
  select w.category, count(*)::int
  from matches m cross join lateral _fun_winners(m.id) w
  join match_participants p on p.id = w.nominee_participant_id
  where m.group_id = p_group and m.status = 'finalized' and p.user_id = p_user
    and w.category = any (_fun_badges()) and is_group_member(p_group)
  group by 1;
$$;

-- ===== Bahaneler =====
create table public.match_excuses (
  participant_id uuid primary key references public.match_participants(id) on delete cascade,
  match_id uuid not null references public.matches(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 140),
  created_at timestamptz not null default now()
);
create index on public.match_excuses (match_id);

-- ===== Mahkeme =====
create table public.court_cases (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  accuser_participant_id uuid not null references public.match_participants(id) on delete cascade,
  accused_participant_id uuid not null references public.match_participants(id) on delete cascade,
  charge text not null check (char_length(charge) between 3 and 140),
  created_at timestamptz not null default now(),
  closes_at timestamptz not null default now() + interval '24 hours',
  defense_started_at timestamptz,
  defense text check (char_length(defense) between 1 and 140),
  check (accuser_participant_id <> accused_participant_id)
);
create index on public.court_cases (match_id);
create index on public.court_cases (accuser_participant_id);
create index on public.court_cases (accused_participant_id);
create table public.court_votes (
  case_id uuid not null references public.court_cases(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  verdict text not null check (verdict in ('suclu', 'beraat', 'acidim')),
  primary key (case_id, voter_id)
);
create index on public.court_votes (voter_id);

alter table public.match_excuses enable row level security;
alter table public.court_cases enable row level security;
alter table public.court_votes enable row level security;
revoke all on public.match_excuses, public.court_cases, public.court_votes from anon, authenticated;

-- Maç bitti mi (bahane ve dava ancak o zaman).
create or replace function public._match_over(p_match uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from matches where id = p_match and status in ('ended', 'finalized'));
$$;

-- Boş metin bahaneyi geri alır.
create or replace function public.save_excuse(p_match uuid, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid;
  t text := nullif(trim(p_body), '');
begin
  select id into me from match_participants
    where match_id = p_match and user_id = auth.uid() and role = 'player' and attendance = 'going';
  if me is null then raise exception 'forbidden' using errcode = '42501'; end if;
  if not _match_over(p_match) then raise exception 'match_not_ended'; end if;
  if t is null then
    delete from match_excuses where participant_id = me;
  else
    if char_length(t) > 140 then raise exception 'bad_text'; end if;
    insert into match_excuses (participant_id, match_id, body) values (me, p_match, t)
      on conflict (participant_id) do update set body = excluded.body, created_at = now();
  end if;
end $$;

create or replace function public.list_excuses(p_match uuid) returns table (participant_id uuid, body text)
language sql stable security definer set search_path = public as $$
  select e.participant_id, e.body from match_excuses e join matches m on m.id = e.match_id
  where e.match_id = p_match and is_group_member(m.group_id) order by e.created_at;
$$;

create or replace function public.open_case(p_match uuid, p_accused uuid, p_charge text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  me uuid;
  target match_participants;
  t text := trim(coalesce(p_charge, ''));
  new_id uuid;
begin
  -- Satır kilidi: aynı kişi aynı anda iki istek atıp sınırı aşamasın.
  select id into me from match_participants
    where match_id = p_match and user_id = auth.uid() and role = 'player' and attendance = 'going' for update;
  if me is null then raise exception 'forbidden' using errcode = '42501'; end if;
  if not _match_over(p_match)
     or (select coalesce(ended_at, ends_at) from matches where id = p_match) < now() - interval '7 days' then
    raise exception 'court_closed';
  end if;
  if p_accused = me then raise exception 'self_accuse'; end if;
  select * into target from match_participants where id = p_accused and match_id = p_match and attendance = 'going' and role = 'player';
  if not found or target.user_id is null then raise exception 'not_accusable'; end if;
  if char_length(t) not between 3 and 140 then raise exception 'bad_text'; end if;
  if (select count(*) from court_cases where match_id = p_match and accuser_participant_id = me) >= 2 then
    raise exception 'too_many_cases';
  end if;
  insert into court_cases (match_id, accuser_participant_id, accused_participant_id, charge)
    values (p_match, me, p_accused, t) returning id into new_id;
  perform _notify(target.user_id, 'court_accused', jsonb_build_object('match_id', p_match));
  return new_id;
end $$;

-- Savunma süresini başlatır, kalan saniyeyi döndürür. İkinci çağrı süreyi baştan başlatmaz.
create or replace function public.start_defense(p_case uuid) returns int
language plpgsql security definer set search_path = public as $$
declare c court_cases;
begin
  select cc.* into c from court_cases cc join match_participants p on p.id = cc.accused_participant_id
    where cc.id = p_case and p.user_id = auth.uid() for update of cc;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  if now() >= c.closes_at then raise exception 'case_closed'; end if;
  if c.defense_started_at is null then
    update court_cases set defense_started_at = now() where id = p_case;
    return 30;
  end if;
  return greatest(0, ceil(30 - extract(epoch from now() - c.defense_started_at)))::int;
end $$;

create or replace function public.submit_defense(p_case uuid, p_text text) returns void
language plpgsql security definer set search_path = public as $$
declare
  c court_cases;
  t text := trim(coalesce(p_text, ''));
begin
  select cc.* into c from court_cases cc join match_participants p on p.id = cc.accused_participant_id
    where cc.id = p_case and p.user_id = auth.uid() for update of cc;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  if c.defense is not null then raise exception 'already_defended'; end if;
  -- 5 saniye ağ gecikmesi payı
  if c.defense_started_at is null or now() > c.defense_started_at + interval '35 seconds' then raise exception 'defense_time_over'; end if;
  if char_length(t) not between 1 and 140 then raise exception 'bad_text'; end if;
  update court_cases set defense = t where id = p_case;
end $$;

create or replace function public.vote_case(p_case uuid, p_verdict text) returns void
language plpgsql security definer set search_path = public as $$
declare c court_cases;
begin
  select cc.* into c from court_cases cc join matches m on m.id = cc.match_id where cc.id = p_case and is_group_member(m.group_id);
  if not found or exists (select 1 from match_participants where user_id = auth.uid()
                          and id in (c.accuser_participant_id, c.accused_participant_id)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if now() >= c.closes_at then raise exception 'case_closed'; end if;
  if p_verdict is null or p_verdict not in ('suclu', 'beraat', 'acidim') then raise exception 'bad_verdict'; end if;
  insert into court_votes (case_id, voter_id, verdict) values (p_case, auth.uid(), p_verdict)
    on conflict (case_id, voter_id) do update set verdict = excluded.verdict;
end $$;

-- Davayı açan (sürerken) ya da maçı/grubu yöneten silebilir.
create or replace function public.delete_case(p_case uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c court_cases;
begin
  select * into c from court_cases where id = p_case;
  if not found or not (can_manage_match(c.match_id) or (now() < c.closes_at and exists (
       select 1 from match_participants where id = c.accuser_participant_id and user_id = auth.uid()))) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from court_cases where id = p_case;
end $$;

-- Maçın davaları. Oy dağılımı ve karar dava kapanınca görünür; eşitlikte ve oy yoksa beraat.
create or replace function public.match_court(p_match uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from matches where id = p_match and is_group_member(group_id)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', c.id, 'accuser', c.accuser_participant_id, 'accused', c.accused_participant_id,
      'charge', c.charge, 'closes_at', c.closes_at, 'open', now() < c.closes_at,
      'role', case when a.user_id = auth.uid() then 'accuser' when d.user_id = auth.uid() then 'accused' else 'jury' end,
      'can_delete', can_manage_match(p_match) or (now() < c.closes_at and coalesce(a.user_id = auth.uid(), false)),
      'defense', c.defense,
      'defense_state', case when c.defense is not null then 'given'
                            when c.defense_started_at is null then case when now() < c.closes_at then 'waiting' else 'missed' end
                            when now() <= c.defense_started_at + interval '35 seconds' then 'running'
                            else 'missed' end,
      'defense_left', greatest(0, ceil(30 - extract(epoch from now() - c.defense_started_at)))::int,
      'votes', v.suclu + v.beraat + v.acidim,
      'mine', (select verdict from court_votes where case_id = c.id and voter_id = auth.uid()),
      'tally', case when now() < c.closes_at then null
                    else jsonb_build_object('suclu', v.suclu, 'beraat', v.beraat, 'acidim', v.acidim) end,
      'verdict', case when now() < c.closes_at then null
                      when v.suclu > greatest(v.beraat, v.acidim) then 'suclu'
                      when v.acidim > greatest(v.beraat, v.suclu) then 'acidim'
                      else 'beraat' end
    ) order by c.created_at desc, c.id), '[]')
    from court_cases c
    join match_participants a on a.id = c.accuser_participant_id
    join match_participants d on d.id = c.accused_participant_id
    cross join lateral (
      select count(*) filter (where verdict = 'suclu') suclu, count(*) filter (where verdict = 'beraat') beraat,
             count(*) filter (where verdict = 'acidim') acidim
      from court_votes where case_id = c.id) v
    where c.match_id = p_match
  );
end $$;

-- Hesap silinince kişinin yazdıkları da silinir: bahaneleri, savunmaları, açtığı davalar.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from match_excuses where participant_id in (select id from match_participants where user_id = me);
  delete from court_cases where accuser_participant_id in (select id from match_participants where user_id = me);
  update court_cases set defense = null where accused_participant_id in (select id from match_participants where user_id = me);
  delete from match_participants where user_id = me and (role = 'spectator' or attendance <> 'going')
    and not exists (select 1 from goal_events e where e.scorer_id = match_participants.id or e.assist_id = match_participants.id or e.key_pass_id = match_participants.id)
    and not exists (select 1 from ratings r where r.rater_participant_id = match_participants.id or r.ratee_participant_id = match_participants.id);
  update match_participants set user_id = null, role = 'guest', guest_name = 'Silinmiş oyuncu' where user_id = me;
  delete from auth.users where id = me;
end $$;

revoke execute on function public._match_over(uuid) from public, anon, authenticated;
revoke execute on function public.badge_collection(uuid, uuid), public.save_excuse(uuid, text), public.list_excuses(uuid),
  public.open_case(uuid, uuid, text), public.start_defense(uuid), public.submit_defense(uuid, text), public.vote_case(uuid, text),
  public.delete_case(uuid), public.match_court(uuid) from public, anon;
grant execute on function public.badge_collection(uuid, uuid), public.save_excuse(uuid, text), public.list_excuses(uuid),
  public.open_case(uuid, uuid, text), public.start_defense(uuid), public.submit_defense(uuid, text), public.vote_case(uuid, text),
  public.delete_case(uuid), public.match_court(uuid) to authenticated;
