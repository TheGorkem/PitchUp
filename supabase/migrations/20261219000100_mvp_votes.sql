-- Maçın oyuncusu oylaması: maçta oynayan her hesap 24 saat içinde bir oyuncuya oy verir.
-- En çok oyu alan maçın oyuncusu olur (eşitlikte maç puanı yüksek olan). Oylar anonim.
create table public.mvp_votes (
  match_id uuid not null references public.matches(id) on delete cascade,
  voter_participant_id uuid not null references public.match_participants(id) on delete cascade,
  nominee_participant_id uuid not null references public.match_participants(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (match_id, voter_participant_id),
  check (voter_participant_id <> nominee_participant_id)
);
alter table public.mvp_votes enable row level security;
revoke all on public.mvp_votes from anon, authenticated;

create or replace function public.submit_mvp_vote(p_match uuid, p_nominee uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me match_participants;
begin
  select * into me from match_participants
    where match_id = p_match and user_id = auth.uid() and role = 'player' and attendance = 'going';
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  if not _in_review_window(p_match) then raise exception 'rating_window_closed'; end if;
  if p_nominee = me.id then raise exception 'self_rating'; end if;
  if not exists (select 1 from match_participants where id = p_nominee and match_id = p_match
                 and attendance = 'going' and role in ('player', 'guest')) then
    raise exception 'not_rateable';
  end if;
  insert into mvp_votes (match_id, voter_participant_id, nominee_participant_id) values (p_match, me.id, p_nominee)
    on conflict (match_id, voter_participant_id) do update set nominee_participant_id = excluded.nominee_participant_id, created_at = now();
end $$;

create or replace function public.my_mvp_vote(p_match uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select v.nominee_participant_id from mvp_votes v join match_participants p on p.id = v.voter_participant_id
  where v.match_id = p_match and p.user_id = auth.uid();
$$;

revoke execute on function public.submit_mvp_vote(uuid, uuid), public.my_mvp_vote(uuid) from public, anon;
grant execute on function public.submit_mvp_vote(uuid, uuid), public.my_mvp_vote(uuid) to authenticated;

-- Kesinleşme girdilerine oy sayıları eklenir: { "<participant_id>": <oy> }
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
    'all', coalesce((select jsonb_agg(score) from grp), '[]'),
    'mvp_votes', coalesce((select jsonb_object_agg(nominee_participant_id, n) from
      (select nominee_participant_id, count(*) n from mvp_votes where match_id = p_match group by nominee_participant_id) v), '{}')
  );
$$;
revoke execute on function public._rating_inputs(uuid) from public, anon, authenticated;
grant execute on function public._rating_inputs(uuid) to service_role;

-- Oyla seçilen maçın oyuncusunun puan satırı yoksa da saklanır.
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
  if coalesce(p_counts, false) then
    for s in select * from jsonb_array_elements(coalesce(p_scores, '[]'::jsonb)) loop
      insert into match_player_scores (match_id, participant_id, score, rater_count, counts_for_rating, is_mvp)
      values (p_match, (s->>'participant_id')::uuid, (s->>'score')::numeric, (s->>'rater_count')::int,
              true, (s->>'participant_id')::uuid = p_mvp);
    end loop;
    -- oyla seçilen ama puan almamış oyuncu
    if p_mvp is not null then
      insert into match_player_scores (match_id, participant_id, score, rater_count, counts_for_rating, is_mvp)
      values (p_match, p_mvp, null, 0, true, true)
      on conflict (match_id, participant_id) do nothing;
    end if;
  end if;

  update matches set status = 'finalized' where id = p_match;

  for u in select user_id from match_participants
           where match_id = p_match and user_id is not null and role = 'player' and attendance = 'going' loop
    perform _recompute_player_stats(m.group_id, u);
    perform _notify(u, 'results_ready', jsonb_build_object('match_id', p_match));
  end loop;
end $$;
revoke execute on function public._finalize_match(uuid, jsonb, boolean, uuid) from public, anon, authenticated;
grant execute on function public._finalize_match(uuid, jsonb, boolean, uuid) to service_role;
