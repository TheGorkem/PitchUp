-- Son incelemeden gelen düzeltmeler.

-- 1) Çevrimdışı kalan goller maç bittikten sonra ulaşabilir: skoru tutan kişi 24 saatlik
--    inceleme penceresinde gol ekleyip geri alabilir (diğerleri itiraz edebilir).
create or replace function public._can_edit_goals(p_match uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select status = 'live' from matches where id = p_match), false)
      or (coalesce((select status = 'ended' from matches where id = p_match), false) and _in_review_window(p_match));
$$;

-- 2) 4'ten az puancı varsa tek tek puanlar ve MVP saklanmaz (puancı tahmin edilebilir); puancı sayısı istemciye kapalı.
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

revoke select on public.match_player_scores from authenticated, anon;
grant select (match_id, participant_id, score, counts_for_rating, is_mvp) on public.match_player_scores to authenticated;

-- 4) Kişi sayısı gelenlerin altına düşürülemez; artınca yedekler sırayla kadroya girer.
create or replace function public.update_match(
  p_match uuid, p_venue_name text, p_venue_address text, p_map_url text,
  p_starts_at timestamptz, p_ends_at timestamptz, p_players_per_team int, p_fee_note text
) returns public.matches
language plpgsql security definer set search_path = public as $$
declare
  m matches;
  r record;
begin
  if not can_manage_match(p_match) then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into m from matches where id = p_match for update;
  if not found or m.status <> 'planned' then raise exception 'match_not_open'; end if;
  if _going_count(p_match) > 2 * p_players_per_team then raise exception 'capacity_below_going'; end if;
  update matches set venue_name = btrim(p_venue_name), venue_address = nullif(btrim(p_venue_address), ''),
    map_url = nullif(btrim(p_map_url), ''), starts_at = p_starts_at, ends_at = p_ends_at,
    players_per_team = p_players_per_team, fee_note = nullif(btrim(p_fee_note), ''),
    reminder_sent_at = case when p_starts_at <> m.starts_at then null else reminder_sent_at end
    where id = p_match returning * into m;
  for r in select id, user_id from match_participants
           where match_id = p_match and attendance = 'waitlist'
           order by responded_at, id
           limit greatest(0, 2 * p_players_per_team - _going_count(p_match)) loop
    update match_participants set attendance = 'going', team = null, slot = null where id = r.id;
    if r.user_id is not null then
      perform _notify(r.user_id, 'promoted', jsonb_build_object('match_id', p_match));
    end if;
  end loop;
  return m;
end $$;

-- 5) Hesap silme (App Store / Play şartı). Maç kayıtları adsız misafire döner ki goller ve
--    başkalarının puanları değişmesin; seyirci/gelmeyen kayıtları silinir.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'forbidden' using errcode = '42501'; end if;
  delete from match_participants where user_id = me and (role = 'spectator' or attendance <> 'going')
    and not exists (select 1 from goal_events e where e.scorer_id = match_participants.id or e.assist_id = match_participants.id or e.key_pass_id = match_participants.id)
    and not exists (select 1 from ratings r where r.rater_participant_id = match_participants.id or r.ratee_participant_id = match_participants.id);
  update match_participants set user_id = null, role = 'guest', guest_name = 'Silinmiş oyuncu' where user_id = me;
  delete from auth.users where id = me;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
