create or replace function public._rating_inputs(p_match uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  with g as (select group_id from matches where id = p_match),
  grp as (
    select r.score, r.match_id, rp.user_id as rater, r.ratee_participant_id as ratee
    from ratings r
    join matches m on m.id = r.match_id
    join match_participants rp on rp.id = r.rater_participant_id
    where m.group_id = (select group_id from g)
  )
  select jsonb_build_object(
    'match', coalesce((select jsonb_agg(jsonb_build_object('rater', rater, 'ratee', ratee, 'score', score)) from grp where match_id = p_match), '[]'),
    'history', coalesce((select jsonb_object_agg(rater, scores) from (select rater, jsonb_agg(score) scores from grp group by rater) h), '{}'),
    'all', coalesce((select jsonb_agg(score) from grp), '[]')
  );
$$;

create or replace function public._due_matches() returns setof uuid
language sql stable security definer set search_path = public as $$
  select id from matches where status = 'ended' and ended_at <= now() - interval '24 hours' order by ended_at;
$$;

revoke execute on function public._rating_inputs(uuid), public._due_matches() from public, anon, authenticated;
grant execute on function public._rating_inputs(uuid), public._due_matches() to service_role;
