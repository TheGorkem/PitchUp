create or replace function public._group_rating_mean(p_group uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(avg(r.score), 6.5)
  from ratings r join matches m on m.id = r.match_id
  where m.group_id = p_group;
$$;

-- Bir oyuncunun gruptaki istatistiklerini kesinleşmiş maçlardan yeniden hesaplar.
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
    (select count(*) from goal_events e where e.scorer_id = any(parts) and e.deleted_at is null and not e.own_goal),
    (select count(*) from goal_events e where e.assist_id = any(parts) and e.deleted_at is null and not e.own_goal),
    (select count(*) from goal_events e where e.key_pass_id = any(parts) and e.deleted_at is null and not e.own_goal),
    (select count(*) from match_player_scores s where s.participant_id = any(parts) and s.is_mvp),
    last
  )
  on conflict (group_id, user_id) do update set
    rating = excluded.rating, rated_matches = excluded.rated_matches, matches = excluded.matches,
    goals = excluded.goals, assists = excluded.assists, key_passes = excluded.key_passes,
    mvps = excluded.mvps, last5 = excluded.last5;
end $$;

-- Bitiş + 30 dk geçmiş canlı maçları bitirir (zamanlanmış iş).
create or replace function public._auto_end_matches() returns int
language plpgsql security definer set search_path = public as $$
declare
  m uuid;
  n int := 0;
begin
  for m in select id from matches where status = 'live' and now() > ends_at + interval '30 minutes' loop
    perform _end_match(m);
    n := n + 1;
  end loop;
  return n;
end $$;

-- Edge Function hesapladığı maç puanlarıyla çağırır; tek transaction'da maçı kesinleştirir.
create or replace function public._finalize_match(p_match uuid, p_scores jsonb, p_counts boolean, p_mvp uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  s jsonb;
  u uuid;
begin
  select * into m from matches where id = p_match for update;
  if not found or m.status <> 'ended' then return; end if;

  update event_disputes d set status = 'expired', closed_at = now()
    from goal_events e where e.id = d.goal_event_id and e.match_id = p_match and d.status = 'open';

  delete from match_player_scores where match_id = p_match;
  for s in select * from jsonb_array_elements(coalesce(p_scores, '[]'::jsonb)) loop
    insert into match_player_scores (match_id, participant_id, score, rater_count, counts_for_rating, is_mvp)
    values (p_match, (s->>'participant_id')::uuid, (s->>'score')::numeric, (s->>'rater_count')::int,
            coalesce(p_counts, false), (s->>'participant_id')::uuid = p_mvp);
  end loop;

  update matches set status = 'finalized' where id = p_match;

  for u in select user_id from match_participants
           where match_id = p_match and user_id is not null and role = 'player' and attendance = 'going' loop
    perform _recompute_player_stats(m.group_id, u);
    perform _notify(u, 'results_ready', jsonb_build_object('match_id', p_match));
  end loop;
end $$;

-- Misafir kaydını grup üyesi bir hesaba bağlar; geçmiş golleri o hesaba geçer.
create or replace function public.link_guest(p_participant uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  p match_participants;
  m matches;
begin
  select * into p from match_participants where id = p_participant;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into m from matches where id = p.match_id;
  if not is_group_admin(m.group_id) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p.role <> 'guest' then raise exception 'not_a_guest'; end if;
  if not exists (select 1 from group_members where group_id = m.group_id and user_id = p_user) then
    raise exception 'not_a_member';
  end if;
  if exists (select 1 from match_participants where match_id = p.match_id and user_id = p_user) then
    raise exception 'already_in_match';
  end if;
  update match_participants set user_id = p_user, role = 'player' where id = p_participant;
  perform _recompute_player_stats(m.group_id, p_user);
end $$;

revoke execute on function public._auto_end_matches(), public._finalize_match(uuid, jsonb, boolean, uuid),
  public._recompute_player_stats(uuid, uuid), public._group_rating_mean(uuid) from public, anon, authenticated;
grant execute on function public._finalize_match(uuid, jsonb, boolean, uuid), public._auto_end_matches() to service_role;
