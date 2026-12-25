begin;
select plan(18);
select has_table('public', t, t) from unnest(array['profiles','groups','group_members','matches','match_participants','goal_events','event_disputes','ratings','match_player_scores','player_group_stats','push_tokens','notifications']) t;
select col_type_is('public','ratings','score','integer','ratings.score integer');
select has_type('public','match_status','match_status enum');
select has_type('public','participant_role','participant_role enum');

-- örnek veri
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000001','a@test.local');
insert into public.profiles (id, display_name) values ('00000000-0000-0000-0000-000000000001','A');
insert into public.groups (id, name, invite_code, created_by) values ('10000000-0000-0000-0000-000000000001','G','ABCD1234','00000000-0000-0000-0000-000000000001');
insert into public.matches (id, group_id, created_by, venue_name, starts_at, ends_at, players_per_team)
  values ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','Saha', now(), now() + interval '1 hour', 7);
insert into public.match_participants (id, match_id, user_id, guest_name, role, attendance) values
  ('30000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001',null,'player','going'),
  ('30000000-0000-0000-0000-000000000002','20000000-0000-0000-0000-000000000001',null,'Misafir','guest','going');

select throws_ok($$insert into public.ratings (match_id, rater_participant_id, ratee_participant_id, score)
  values ('20000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000002',11)$$,
  '23514', null, 'puan 10 üstü reddedilir');
select throws_ok($$insert into public.match_participants (match_id, user_id, guest_name, role, attendance)
  values ('20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001',null,'guest','going')$$,
  '23514', null, 'misafir satırı hesapla olamaz');
select throws_ok($$insert into public.matches (group_id, created_by, venue_name, starts_at, ends_at, players_per_team)
  values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','S', now(), now() - interval '1 hour', 7)$$,
  '23514', null, 'bitiş başlangıçtan önce olamaz');
select * from finish();
rollback;
