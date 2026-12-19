begin;
\ir _helpers.psql
select plan(9);
select tests.make_users(9);
create temp table ctx (g uuid, m uuid, guest uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(9);
update ctx set m = tests.make_match(g, 7);
insert into public.match_participants (match_id, user_id, role, attendance) select m, tests.uid(9), 'spectator', 'going' from ctx;
insert into public.match_participants (id, match_id, guest_name, role, attendance) select '40000000-0000-0000-0000-0000000000aa', m, 'Misafir', 'guest', 'going' from ctx;
update public.matches set status = 'ended', score_state = 'confirmed', ended_at = now() - interval '1 hour', score_confirmed_at = now() - interval '1 hour' where id = (select m from ctx);

select tests.as_user(tests.uid(1));
select throws_ok($$select public.submit_ratings((select m from ctx), jsonb_build_array(jsonb_build_object('ratee_participant_id', tests.pid(2), 'score', 0)))$$, '23514', null, '0 puan reddedilir');
select throws_ok($$select public.submit_ratings((select m from ctx), jsonb_build_array(jsonb_build_object('ratee_participant_id', tests.pid(1), 'score', 8)))$$, 'P0001', 'self_rating', 'kendine puan verilemez');
select throws_ok($$select public.submit_ratings((select m from ctx), jsonb_build_array(jsonb_build_object('ratee_participant_id', tests.pid(9), 'score', 8)))$$, 'P0001', 'not_rateable', 'seyirciye puan verilemez');
select is(public.submit_ratings((select m from ctx), jsonb_build_array(
  jsonb_build_object('ratee_participant_id', tests.pid(2), 'score', 7),
  jsonb_build_object('ratee_participant_id', '40000000-0000-0000-0000-0000000000aa', 'score', 6))), 2, 'oyuncuya ve misafire puan verilir');
select is(public.submit_ratings((select m from ctx), jsonb_build_array(jsonb_build_object('ratee_participant_id', tests.pid(2), 'score', 9))), 1, 'pencere içinde değiştirilebilir');
select tests.as_postgres();
select is((select count(*)::int from public.ratings where match_id = (select m from ctx)), 2, 'tekrar gönderim satır eklemez');
select is((select score from public.ratings where ratee_participant_id = tests.pid(2)), 9, 'son değer geçerli');

select tests.as_user(tests.uid(9));
select throws_ok($$select public.submit_ratings((select m from ctx), jsonb_build_array(jsonb_build_object('ratee_participant_id', tests.pid(2), 'score', 7)))$$, '42501', null, 'seyirci puan veremez');

select tests.as_postgres();
update public.matches set ended_at = now() - interval '25 hours', score_confirmed_at = now() - interval '25 hours' where id = (select m from ctx);
select tests.as_user(tests.uid(3));
select throws_ok($$select public.submit_ratings((select m from ctx), jsonb_build_array(jsonb_build_object('ratee_participant_id', tests.pid(2), 'score', 7)))$$, 'P0001', 'rating_window_closed', '24 saat sonra puan verilemez');
select * from finish();
rollback;
