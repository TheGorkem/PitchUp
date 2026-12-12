-- Takımları ve dizilişi kaydeder. Atanmamış (listede olmayan) going oyuncuların takımı temizlenir.
create or replace function public.save_teams(p_match uuid, p_assignments jsonb, p_formation_a text, p_formation_b text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  a jsonb;
  p match_participants;
begin
  select * into m from matches where id = p_match for update;
  if not found or not can_manage_match(p_match) then raise exception 'forbidden' using errcode = '42501'; end if;
  if m.teams_locked or m.status <> 'planned' then raise exception 'teams_locked'; end if;

  update match_participants set team = null, slot = null where match_id = p_match;
  for a in select * from jsonb_array_elements(coalesce(p_assignments, '[]'::jsonb)) loop
    select * into p from match_participants where id = (a->>'participant_id')::uuid and match_id = p_match;
    if not found or p.role = 'spectator' or p.attendance <> 'going' then raise exception 'not_a_player'; end if;
    update match_participants
      set team = (a->>'team')::team_side, slot = nullif(a->>'slot', '')
      where id = p.id;
  end loop;
  update matches set formation_a = p_formation_a, formation_b = p_formation_b where id = p_match;

  perform _notify(mp.user_id, 'teams_final', jsonb_build_object('match_id', p_match))
    from match_participants mp
    where mp.match_id = p_match and mp.user_id is not null and mp.attendance = 'going' and mp.role = 'player';
end $$;
