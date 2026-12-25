create or replace function public._in_review_window(p_match uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'ended' and now() < ended_at + interval '24 hours' from matches where id = p_match), false);
$$;

-- Canlı maçta veya bitmiş maçta pencere içinde açık itiraz varken skor düzeltilebilir.
create or replace function public._can_edit_goals(p_match uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'live' from matches where id = p_match), false)
      or (_in_review_window(p_match) and exists (
            select 1 from event_disputes d join goal_events e on e.id = d.goal_event_id
            where e.match_id = p_match and d.status = 'open'));
$$;

create or replace function public.raise_dispute(p_goal uuid, p_note text) returns public.event_disputes
language plpgsql security definer set search_path = public as $$
declare
  g goal_events;
  d event_disputes;
begin
  select * into g from goal_events where id = p_goal;
  if not found or not exists (
    select 1 from match_participants
    where match_id = g.match_id and user_id = auth.uid() and role = 'player' and attendance = 'going'
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not _in_review_window(g.match_id) then raise exception 'dispute_window_closed'; end if;
  insert into event_disputes (goal_event_id, raised_by, note) values (p_goal, auth.uid(), nullif(btrim(p_note), ''))
    returning * into d;
  perform _notify(m.scorekeeper_id, 'dispute_raised', jsonb_build_object('match_id', g.match_id, 'dispute_id', d.id))
    from matches m where m.id = g.match_id and m.scorekeeper_id is not null;
  return d;
end $$;

create or replace function public.resolve_dispute(p_dispute uuid, p_action text) returns void
language plpgsql security definer set search_path = public as $$
declare
  d event_disputes;
  m matches;
begin
  if p_action not in ('resolved', 'dismissed') then raise exception 'invalid_action'; end if;
  select * into d from event_disputes where id = p_dispute;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  select x.* into m from matches x join goal_events e on e.match_id = x.id where e.id = d.goal_event_id;
  perform _require_scorekeeper(m.scorekeeper_id);
  update event_disputes set status = p_action::dispute_status, closed_at = now() where id = p_dispute and status = 'open';
end $$;
