begin;
\ir _helpers.psql
select plan(10);
select tests.make_users(4);
create temp table ctx (g uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(3);

select tests.as_user(tests.uid(2));
select lives_ok($$ select public.report_user(tests.uid(3), (select g from ctx), 'abuse', 'Maçta küfretti') $$, 'grup arkadaşımı şikayet ederim');
select throws_ok($$ select public.report_user(tests.uid(2), (select g from ctx), 'abuse', null) $$, 'self_report', 'kendimi şikayet edemem');
select throws_ok($$ select public.report_user(tests.uid(4), (select g from ctx), 'abuse', null) $$, '42501', null, 'grupta olmayanı şikayet edemem');
select throws_ok($$ select public.report_user(tests.uid(3), (select g from ctx), 'xyz', null) $$, 'bad_reason', 'geçersiz sebep');

select lives_ok($$ select public.block_user(tests.uid(3)) $$, 'engellerim');
select lives_ok($$ select public.block_user(tests.uid(3)) $$, 'iki kez engellemek hata vermez');
select is(public.my_blocks(), array[tests.uid(3)], 'engellediklerim listesi');
select lives_ok($$ select public.unblock_user(tests.uid(3)) $$, 'engeli kaldırırım');
select is(public.my_blocks(), '{}'::uuid[], 'liste boşaldı');

select tests.as_postgres();
select is((select count(*)::int from public.notifications where kind = 'report' and user_id = tests.uid(1)), 1, 'grup yöneticisine şikayet bildirimi gider');

select * from finish();
rollback;
