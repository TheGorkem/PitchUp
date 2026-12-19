begin;
\ir _helpers.psql
select plan(13);
select tests.make_users(9);
create temp table ctx (g uuid, m uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(9);
update ctx set m = tests.make_match(g, 8);
-- U2 maçı oluşturmuş ve skoru tutuyor; U1 grup yöneticisi
update public.matches set created_by = tests.uid(2), scorekeeper_id = tests.uid(2) where id = (select m from ctx);
update public.match_participants set team = case when user_id in (tests.uid(1), tests.uid(2), tests.uid(3), tests.uid(4)) then 'A'::public.team_side else 'B' end where match_id = (select m from ctx);

select tests.as_user(tests.uid(3));
select throws_ok($$select public.start_match((select m from ctx))$$, '42501', null, 'sıradan oyuncu maçı başlatamaz');
select tests.as_user(tests.uid(2));
select lives_ok($$select public.start_match((select m from ctx))$$, 'skoru tutan başlatır');
select tests.as_postgres();
select ok((select teams_locked and status = 'live' and started_at is not null from public.matches where id = (select m from ctx)), 'başlayınca canlı ve takımlar kilitli');

select tests.as_user(tests.uid(2));
select public.record_goal('50000000-0000-0000-0000-000000000001', (select m from ctx), 'A', tests.pid(3), tests.pid(4), null, false, 5);
select public.record_goal('50000000-0000-0000-0000-000000000001', (select m from ctx), 'A', tests.pid(3), tests.pid(4), null, false, 5);
select is((select count(*)::int from public.goal_events where match_id = (select m from ctx)), 1, 'aynı id ile tekrar gönderim tek gol');
select throws_ok($$select public.record_goal(gen_random_uuid(), (select m from ctx), 'A', tests.pid(3), tests.pid(3), null, false, 6)$$, 'P0001', 'assist_is_scorer', 'asist golü atan olamaz');
select throws_ok($$select public.record_goal(gen_random_uuid(), (select m from ctx), 'A', tests.pid(9), null, null, false, 6)$$, 'P0001', 'not_a_player', 'kadroda olmayan gol atamaz');

select tests.as_user(tests.uid(3));
select throws_ok($$select public.record_goal(gen_random_uuid(), (select m from ctx), 'A', tests.pid(3), null, null, false, 7)$$, '42501', null, 'skoru tutmayan gol giremez');

select tests.as_user(tests.uid(2));
select public.delete_goal('50000000-0000-0000-0000-000000000001');
select tests.as_postgres();
select ok((select deleted_at is not null from public.goal_events where id = '50000000-0000-0000-0000-000000000001'), 'geri al golü siler');

-- U2 telefonu kapandı: yönetici U1 skoru devralır
select tests.as_user(tests.uid(1));
select public.transfer_scorekeeper((select m from ctx), tests.uid(1));
select tests.as_user(tests.uid(2));
select throws_ok($$select public.record_goal(gen_random_uuid(), (select m from ctx), 'B', tests.pid(5), null, null, false, 8)$$, '42501', null, 'eski skoru tutan artık gol giremez');
select tests.as_user(tests.uid(1));
select lives_ok($$select public.record_goal(gen_random_uuid(), (select m from ctx), 'B', tests.pid(5), null, null, false, 8)$$, 'devralan gol girer');

select public.end_match((select m from ctx));
select tests.as_postgres();
select ok((select status = 'ended' and ended_at is not null from public.matches where id = (select m from ctx)), 'maç biter');
select is((select count(*)::int from public.notifications where kind = 'rating_open'), 8, 'oynayan 8 hesaba puanlama bildirimi');
update public.matches set status = 'finalized' where id = (select m from ctx);
select tests.as_user(tests.uid(1));
select throws_ok($$select public.record_goal(gen_random_uuid(), (select m from ctx), 'B', tests.pid(5), null, null, false, 9)$$, 'P0001', 'match_not_live', 'kesinleşmiş maça gol girilemez');
select tests.as_postgres();
update public.matches set status = 'ended', score_state = 'confirmed' where id = (select m from ctx);
select tests.as_user(tests.uid(1));
select * from finish();
rollback;
