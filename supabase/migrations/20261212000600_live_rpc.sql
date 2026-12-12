-- Skoru değiştirme yetkisi: maç canlıyken skoru tutan. Task 10 bitmiş maçta açık itiraz durumunu ekler.
create or replace function public._can_edit_goals(p_match uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'live' from matches where id = p_match), false);
$$;

create or replace function public._require_scorekeeper(p_scorekeeper uuid) returns void
language plpgsql stable set search_path = public as $$
begin
  if auth.uid() is null or p_scorekeeper is distinct from auth.uid() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

create or replace function public._check_player(p_match uuid, p_participant uuid) returns void
language plpgsql stable set search_path = public as $$
begin
  if p_participant is null then return; end if;
  perform 1 from match_participants
    where id = p_participant and match_id = p_match and attendance = 'going' and role in ('player', 'guest');
  if not found then raise exception 'not_a_player'; end if;
end $$;

create or replace function public.start_match(p_match uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m matches;
begin
  select * into m from matches where id = p_match for update;
  if not found or not (m.scorekeeper_id = auth.uid() or can_manage_match(p_match)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if m.status <> 'planned' then raise exception 'match_not_open'; end if;
  update matches set status = 'live', teams_locked = true, started_at = now() where id = p_match;
end $$;

create or replace function public.record_goal(
  p_id uuid, p_match uuid, p_team public.team_side, p_scorer uuid, p_assist uuid, p_key_pass uuid, p_own_goal boolean, p_minute int
) returns public.goal_events
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  g goal_events;
begin
  select * into g from goal_events where id = p_id;
  if found then
    if g.match_id <> p_match then raise exception 'forbidden' using errcode = '42501'; end if;
    return g; -- aynı kaydın tekrar gönderimi: değişiklik yok
  end if;
  select * into m from matches where id = p_match;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  perform _require_scorekeeper(m.scorekeeper_id);
  if not _can_edit_goals(m.id) then raise exception 'match_not_live'; end if;
  perform _check_player(p_match, p_scorer);
  perform _check_player(p_match, p_assist);
  perform _check_player(p_match, p_key_pass);
  if p_assist = p_scorer then raise exception 'assist_is_scorer'; end if;
  if p_key_pass is not null and (p_key_pass = p_scorer or p_key_pass = p_assist) then raise exception 'key_pass_duplicate'; end if;
  insert into goal_events (id, match_id, team, scorer_id, assist_id, key_pass_id, own_goal, minute, created_by)
    values (p_id, p_match, p_team, p_scorer, p_assist, p_key_pass, coalesce(p_own_goal, false), p_minute, auth.uid())
    on conflict (id) do nothing;
  select * into g from goal_events where id = p_id;
  return g;
end $$;

create or replace function public.delete_goal(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  g goal_events;
  m matches;
begin
  select * into g from goal_events where id = p_id;
  if not found then return; end if; -- henüz ulaşmamış bir kaydın geri alınması
  select * into m from matches where id = g.match_id;
  perform _require_scorekeeper(m.scorekeeper_id);
  if not _can_edit_goals(m.id) then raise exception 'match_not_live'; end if;
  update goal_events set deleted_at = now() where id = p_id and deleted_at is null;
end $$;

create or replace function public.transfer_scorekeeper(p_match uuid, p_to_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m matches;
begin
  select * into m from matches where id = p_match for update;
  if not found or not (m.scorekeeper_id = auth.uid() or can_manage_match(p_match)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (select 1 from match_participants where match_id = p_match and user_id = p_to_user and attendance = 'going' and role = 'player')
     and not exists (select 1 from group_members where group_id = m.group_id and user_id = p_to_user and role = 'admin')
     and m.created_by is distinct from p_to_user then
    raise exception 'not_a_player';
  end if;
  update matches set scorekeeper_id = p_to_user where id = p_match;
end $$;

-- Yetki kontrolü olmadan bitirir: zamanlanmış iş ve end_match kullanır.
create or replace function public._end_match(p_match uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update matches set status = 'ended', ended_at = now() where id = p_match and status = 'live';
  if not found then return; end if;
  perform _notify(mp.user_id, 'rating_open', jsonb_build_object('match_id', p_match))
    from match_participants mp
    where mp.match_id = p_match and mp.user_id is not null and mp.role = 'player' and mp.attendance = 'going';
end $$;

create or replace function public.end_match(p_match uuid) returns void
language plpgsql security definer set search_path = public as $$
declare m matches;
begin
  select * into m from matches where id = p_match for update;
  if not found or not (m.scorekeeper_id = auth.uid() or can_manage_match(p_match)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if m.status <> 'live' then raise exception 'match_not_live'; end if;
  perform _end_match(p_match);
end $$;

revoke execute on function public._end_match(uuid) from public, anon, authenticated;
