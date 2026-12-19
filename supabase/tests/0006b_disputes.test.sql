begin;
\ir _helpers.psql
select plan(8);
select tests.make_users(9);
create temp table ctx (g uuid, m uuid, d uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(9);
update ctx set m = tests.make_match(g, 8);
insert into public.match_participants (match_id, user_id, role, attendance) select m, tests.uid(9), 'spectator', 'going' from ctx;
update public.matches set status = 'ended', score_state = 'confirmed', started_at = now() - interval '2 hours', ended_at = now() - interval '1 hour', score_confirmed_at = now() - interval '1 hour', teams_locked = true where id = (select m from ctx);
insert into public.goal_events (id, match_id, team, scorer_id) select '60000000-0000-0000-0000-000000000001', m, 'A', tests.pid(3) from ctx;

select tests.as_user(tests.uid(2));
select throws_ok($$select public.delete_goal('60000000-0000-0000-0000-000000000001')$$, '42501', null, 'skoru tutmayan bitmiş maçta gol silemez');
select tests.as_user(tests.uid(1));

select tests.as_user(tests.uid(9));
select throws_ok($$select public.raise_dispute('60000000-0000-0000-0000-000000000001', 'x')$$, '42501', null, 'seyirci itiraz edemez');

select tests.as_user(tests.uid(5));
update ctx set d = (select id from public.raise_dispute('60000000-0000-0000-0000-000000000001', 'Golü Mert attı'));
select is((select status::text from public.event_disputes where id = (select d from ctx)), 'open', 'oyuncu itiraz açar');
select throws_ok($$select public.resolve_dispute((select d from ctx), 'resolved')$$, '42501', null, 'skoru tutmayan itirazı kapatamaz');

select tests.as_user(tests.uid(1));
select lives_ok($$select public.delete_goal('60000000-0000-0000-0000-000000000001')$$, 'açık itiraz varken skoru tutan golü siler');
select lives_ok($$select public.record_goal('60000000-0000-0000-0000-000000000002', (select m from ctx), 'A', tests.pid(4), null, null, false, 30)$$, 've düzeltilmiş golü girer');
select public.resolve_dispute((select d from ctx), 'resolved');
select tests.as_postgres();
select is((select status::text from public.event_disputes where id = (select d from ctx)), 'resolved', 'itiraz kapanır');

update public.matches set ended_at = now() - interval '25 hours', score_confirmed_at = now() - interval '25 hours' where id = (select m from ctx);
select tests.as_user(tests.uid(5));
select throws_ok($$select public.raise_dispute('60000000-0000-0000-0000-000000000002', 'geç')$$, 'P0001', 'dispute_window_closed', '24 saat sonra itiraz edilemez');
select * from finish();
rollback;
