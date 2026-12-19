begin;
\ir _helpers.psql
select plan(10);
select tests.make_users(6);
create temp table ctx (g uuid, m uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(6);
update ctx set m = tests.make_match(g, 5);
insert into public.match_participants (match_id, user_id, role, attendance) select m, tests.uid(6), 'spectator', 'going' from ctx;
update public.matches set status = 'ended', score_state = 'confirmed', started_at = now() - interval '2 hours', ended_at = now() - interval '1 hour', score_confirmed_at = now() - interval '1 hour' where id = (select m from ctx);

select tests.as_user(tests.uid(1));
select lives_ok($$select public.submit_mvp_vote((select m from ctx), tests.pid(2))$$, 'oyuncu maçın oyuncusunu seçer');
select lives_ok($$select public.submit_mvp_vote((select m from ctx), tests.pid(3))$$, 'oyunu değiştirebilir');
select is(public.my_mvp_vote((select m from ctx)), tests.pid(3), 'kendi oyunu görür');
select throws_ok($$select public.submit_mvp_vote((select m from ctx), tests.pid(1))$$, 'P0001', 'self_rating', 'kendine oy veremez');
select throws_ok($$select public.submit_mvp_vote((select m from ctx), gen_random_uuid())$$, 'P0001', 'not_rateable', 'maçta olmayana oy verilemez');
select throws_ok($$select * from public.mvp_votes$$, '42501', null, 'oylar istemciye kapalı');
select tests.as_user(tests.uid(6));
select throws_ok($$select public.submit_mvp_vote((select m from ctx), tests.pid(2))$$, '42501', null, 'seyirci oy veremez');
select tests.as_user(tests.uid(2));
select public.submit_mvp_vote((select m from ctx), tests.pid(3));
select tests.as_postgres();
select is((public._rating_inputs((select m from ctx))->'mvp_votes'->>(tests.pid(3)::text))::int, 2, 'kesinleşmeye oy sayıları gider');
update public.matches set ended_at = now() - interval '25 hours', score_confirmed_at = now() - interval '25 hours' where id = (select m from ctx);
select tests.as_user(tests.uid(4));
select throws_ok($$select public.submit_mvp_vote((select m from ctx), tests.pid(2))$$, 'P0001', 'rating_window_closed', '24 saat sonra oy verilemez');
select tests.as_postgres();
select public._finalize_match((select m from ctx),
  jsonb_build_array(jsonb_build_object('participant_id', tests.pid(2), 'score', 9.0, 'rater_count', 4)), true, tests.pid(3));
select is((select is_mvp from public.match_player_scores where match_id = (select m from ctx) and participant_id = tests.pid(3)), true,
  'puan satırı olmayan oy birincisi de maçın oyuncusu olarak saklanır');
select * from finish();
rollback;
