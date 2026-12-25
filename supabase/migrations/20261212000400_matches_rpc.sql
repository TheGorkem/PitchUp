create or replace function public._notify(p_user uuid, p_kind text, p_payload jsonb) returns void
language sql security definer set search_path = public as $$
  insert into notifications (user_id, kind, payload) values (p_user, p_kind, p_payload);
$$;

create or replace function public._require_member(g uuid) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not is_group_member(g) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

create or replace function public._going_count(p_match uuid) returns int
language sql stable set search_path = public as $$
  select count(*)::int from match_participants
  where match_id = p_match and attendance = 'going' and role in ('player', 'guest');
$$;

-- Bir oyuncu kadrodan ayrıldıktan sonra: en eski yedeği kadroya al, gerekirse oluşturanı uyar.
create or replace function public._after_leave(p_match uuid, p_had_team boolean) returns void
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  next_id uuid;
  next_user uuid;
begin
  select * into m from matches where id = p_match;
  if _going_count(p_match) < 2 * m.players_per_team then
    select id, user_id into next_id, next_user from match_participants
      where match_id = p_match and attendance = 'waitlist'
      order by responded_at, id limit 1;
    if next_id is not null then
      update match_participants set attendance = 'going', team = null, slot = null where id = next_id;
      if next_user is not null then
        perform _notify(next_user, 'promoted', jsonb_build_object('match_id', p_match));
      end if;
    end if;
  end if;
  if (p_had_team or exists (select 1 from match_participants where match_id = p_match and team is not null))
     and m.created_by is not null then
    perform _notify(m.created_by, 'teams_need_update', jsonb_build_object('match_id', p_match));
  end if;
end $$;

create or replace function public.create_match(
  p_group uuid, p_venue_name text, p_venue_address text, p_map_url text,
  p_starts_at timestamptz, p_ends_at timestamptz, p_players_per_team int, p_fee_note text
) returns public.matches
language plpgsql security definer set search_path = public as $$
declare m matches;
begin
  perform _require_member(p_group);
  insert into matches (group_id, created_by, venue_name, venue_address, map_url, starts_at, ends_at, players_per_team, fee_note, scorekeeper_id)
    values (p_group, auth.uid(), btrim(p_venue_name), nullif(btrim(p_venue_address), ''), nullif(btrim(p_map_url), ''),
            p_starts_at, p_ends_at, p_players_per_team, nullif(btrim(p_fee_note), ''), auth.uid())
    returning * into m;
  insert into match_participants (match_id, user_id, role, attendance) values (m.id, auth.uid(), 'player', 'going');
  perform _notify(gm.user_id, 'match_created', jsonb_build_object('match_id', m.id, 'starts_at', m.starts_at, 'venue', m.venue_name))
    from group_members gm where gm.group_id = p_group and gm.user_id <> auth.uid();
  return m;
end $$;

create or replace function public.update_match(
  p_match uuid, p_venue_name text, p_venue_address text, p_map_url text,
  p_starts_at timestamptz, p_ends_at timestamptz, p_players_per_team int, p_fee_note text
) returns public.matches
language plpgsql security definer set search_path = public as $$
declare m matches;
begin
  if not can_manage_match(p_match) then raise exception 'forbidden' using errcode = '42501'; end if;
  update matches set venue_name = btrim(p_venue_name), venue_address = nullif(btrim(p_venue_address), ''),
    map_url = nullif(btrim(p_map_url), ''), starts_at = p_starts_at, ends_at = p_ends_at,
    players_per_team = p_players_per_team, fee_note = nullif(btrim(p_fee_note), '')
    where id = p_match and status = 'planned' returning * into m;
  if not found then raise exception 'match_not_open'; end if;
  return m;
end $$;

create or replace function public.set_attendance(p_match uuid, p_choice text) returns public.match_participants
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  prev match_participants;
  res match_participants;
  was_going boolean;
begin
  if p_choice not in ('going', 'not_going', 'spectator') then raise exception 'invalid_choice'; end if;
  select * into m from matches where id = p_match for update;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  perform _require_member(m.group_id);
  if m.status <> 'planned' then raise exception 'match_not_open'; end if;

  select * into prev from match_participants where match_id = p_match and user_id = auth.uid();
  was_going := found and prev.attendance = 'going' and prev.role = 'player';

  if p_choice = 'going' then
    if was_going or (found and prev.attendance = 'waitlist') then return prev; end if;
    insert into match_participants (match_id, user_id, role, attendance, responded_at)
      values (p_match, auth.uid(), 'player',
              case when _going_count(p_match) < 2 * m.players_per_team then 'going' else 'waitlist' end::attendance,
              clock_timestamp())
      on conflict (match_id, user_id) do update
        set role = excluded.role, attendance = excluded.attendance, responded_at = excluded.responded_at,
            team = null, slot = null
      returning * into res;
  else
    insert into match_participants (match_id, user_id, role, attendance)
      values (p_match, auth.uid(),
              case when p_choice = 'spectator' then 'spectator' else 'player' end::participant_role,
              case when p_choice = 'spectator' then 'going' else 'not_going' end::attendance)
      on conflict (match_id, user_id) do update
        set role = excluded.role, attendance = excluded.attendance, team = null, slot = null
      returning * into res;
    if was_going then perform _after_leave(p_match, prev.team is not null); end if;
  end if;
  return res;
end $$;

create or replace function public.add_guest(p_match uuid, p_name text) returns public.match_participants
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  res match_participants;
begin
  select * into m from matches where id = p_match for update;
  if not found or not can_manage_match(p_match) then raise exception 'forbidden' using errcode = '42501'; end if;
  if m.status <> 'planned' then raise exception 'match_not_open'; end if;
  if char_length(btrim(coalesce(p_name, ''))) = 0 then raise exception 'name_required'; end if;
  insert into match_participants (match_id, guest_name, role, attendance)
    values (p_match, btrim(p_name), 'guest',
            case when _going_count(p_match) < 2 * m.players_per_team then 'going' else 'waitlist' end::attendance)
    returning * into res;
  return res;
end $$;

create or replace function public.remove_participant(p_participant uuid) returns void
language plpgsql security definer set search_path = public as $$
declare p match_participants;
begin
  select * into p from match_participants where id = p_participant;
  if not found or not can_manage_match(p.match_id) then raise exception 'forbidden' using errcode = '42501'; end if;
  perform 1 from matches where id = p.match_id and status = 'planned' for update;
  if not found then raise exception 'match_not_open'; end if;
  delete from match_participants where id = p_participant;
  if p.attendance = 'going' and p.role in ('player', 'guest') then perform _after_leave(p.match_id, p.team is not null); end if;
end $$;

revoke execute on function public._notify(uuid, text, jsonb), public._after_leave(uuid, boolean), public._going_count(uuid) from public, anon, authenticated;
