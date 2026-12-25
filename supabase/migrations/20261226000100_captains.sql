-- Kaptanlar: yönetici her takıma bir kaptan seçer, kaptan kendi takımının dizilişini ve yerlerini kaydeder.
alter table public.matches
  add column captain_a uuid references public.match_participants(id) on delete set null,
  add column captain_b uuid references public.match_participants(id) on delete set null;

create or replace function public.set_captains(p_match uuid, p_captain_a uuid, p_captain_b uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  c record;
begin
  select * into m from matches where id = p_match for update;
  if not found or not can_manage_match(p_match) then raise exception 'forbidden' using errcode = '42501'; end if;
  if m.teams_locked or m.status <> 'planned' then raise exception 'teams_locked'; end if;
  if p_captain_a is not null and p_captain_a = p_captain_b then raise exception 'same_captain'; end if;

  for c in select * from (values ('A'::team_side, p_captain_a), ('B'::team_side, p_captain_b)) v(side, pid) where pid is not null loop
    perform 1 from match_participants
      where id = c.pid and match_id = p_match and role <> 'spectator' and attendance = 'going';
    if not found then raise exception 'not_a_player'; end if;
    perform 1 from match_participants where id = c.pid and user_id is not null;
    if not found then raise exception 'captain_needs_account'; end if;
    -- Kaptan kendi takımında oynar; yeri dizilişte kaptana kalır.
    update match_participants set team = c.side, slot = case when team = c.side then slot end where id = c.pid;
  end loop;

  update matches set captain_a = p_captain_a, captain_b = p_captain_b where id = p_match;

  perform _notify(mp.user_id, 'captain', jsonb_build_object('match_id', p_match, 'team', case when mp.id = p_captain_a then 'A' else 'B' end))
    from match_participants mp
    where mp.id in (p_captain_a, p_captain_b)
      and mp.id is distinct from (case when mp.id = p_captain_a then m.captain_a else m.captain_b end);
end $$;

-- Kaptan yalnızca kendi takımındaki oyuncuların yerini ve kendi takımının dizilişini değiştirir.
create or replace function public.save_my_team(p_match uuid, p_formation text, p_slots jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  me match_participants;
  side team_side;
  s jsonb;
  p match_participants;
begin
  select * into m from matches where id = p_match for update;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into me from match_participants where match_id = p_match and user_id = auth.uid();
  if not found then raise exception 'not_captain'; end if;
  side := case when me.id = m.captain_a then 'A'::team_side when me.id = m.captain_b then 'B'::team_side end;
  if side is null or me.team is distinct from side then raise exception 'not_captain'; end if;
  if m.teams_locked or m.status <> 'planned' then raise exception 'teams_locked'; end if;

  for s in select * from jsonb_array_elements(coalesce(p_slots, '[]'::jsonb)) loop
    select * into p from match_participants where id = (s->>'participant_id')::uuid and match_id = p_match;
    if not found or p.team is distinct from side then raise exception 'not_in_team'; end if;
  end loop;

  update match_participants set slot = null where match_id = p_match and team = side;
  for s in select * from jsonb_array_elements(coalesce(p_slots, '[]'::jsonb)) loop
    update match_participants set slot = nullif(s->>'slot', '') where id = (s->>'participant_id')::uuid;
  end loop;
  if side = 'A' then update matches set formation_a = p_formation where id = p_match;
  else update matches set formation_b = p_formation where id = p_match; end if;
end $$;

revoke execute on function public.set_captains(uuid, uuid, uuid) from public, anon;
revoke execute on function public.save_my_team(uuid, text, jsonb) from public, anon;
grant execute on function public.set_captains(uuid, uuid, uuid) to authenticated;
grant execute on function public.save_my_team(uuid, text, jsonb) to authenticated;
