-- Oyuncu, maçtaki diğer oyunculara ve misafirlere 1–10 puan verir. Puan değerleri hiçbir zaman istemciye dönmez.
create or replace function public.submit_ratings(p_match uuid, p_scores jsonb) returns int
language plpgsql security definer set search_path = public as $$
declare
  me match_participants;
  s jsonb;
  ratee match_participants;
  n int := 0;
begin
  select * into me from match_participants
    where match_id = p_match and user_id = auth.uid() and role = 'player' and attendance = 'going';
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  if not _in_review_window(p_match) then raise exception 'rating_window_closed'; end if;

  for s in select * from jsonb_array_elements(coalesce(p_scores, '[]'::jsonb)) loop
    if (s->>'ratee_participant_id')::uuid = me.id then raise exception 'self_rating'; end if;
    select * into ratee from match_participants
      where id = (s->>'ratee_participant_id')::uuid and match_id = p_match
        and attendance = 'going' and role in ('player', 'guest');
    if not found then raise exception 'not_rateable'; end if;
    insert into ratings (match_id, rater_participant_id, ratee_participant_id, score)
      values (p_match, me.id, ratee.id, (s->>'score')::int)
      on conflict (match_id, rater_participant_id, ratee_participant_id)
        do update set score = excluded.score, created_at = now();
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.my_rating_status(p_match uuid)
returns table (ratee_participant_id uuid, rated boolean)
language sql stable security definer set search_path = public as $$
  with me as (
    select id from match_participants
    where match_id = p_match and user_id = auth.uid() and role = 'player' and attendance = 'going'
  )
  select p.id, exists (
    select 1 from ratings r where r.match_id = p_match and r.rater_participant_id = (select id from me) and r.ratee_participant_id = p.id
  )
  from match_participants p
  where p.match_id = p_match and p.attendance = 'going' and p.role in ('player', 'guest')
    and p.id <> coalesce((select id from me), '00000000-0000-0000-0000-000000000000')
    and exists (select 1 from me);
$$;
