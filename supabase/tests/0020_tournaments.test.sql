begin;
\ir _helpers.psql
select plan(12);
select tests.make_users(5);
create temp table ctx (g uuid, t uuid, k uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(4);

-- lig: 3 takım, 3 maç
select tests.as_user(tests.uid(1));
update ctx set t = public.create_tournament((select g from ctx), 'Kış Ligi', 'league',
  jsonb_build_array(
    jsonb_build_object('name', 'Kartallar', 'members', jsonb_build_array(tests.uid(1))),
    jsonb_build_object('name', 'Aslanlar', 'members', jsonb_build_array(tests.uid(2))),
    jsonb_build_object('name', 'Kurtlar', 'members', jsonb_build_array(tests.uid(3)))),
  '[{"round":1,"slot":0,"home":1,"away":2},{"round":2,"slot":0,"home":0,"away":2},{"round":3,"slot":0,"home":1,"away":0}]'::jsonb);
select tests.as_postgres();
select is((select count(*)::int from public.tournament_fixtures where tournament_id = (select t from ctx)), 3, 'lig fikstürü kaydedilir');
select is((select count(*)::int from public.tournament_teams where tournament_id = (select t from ctx)), 3, 'takımlar kaydedilir');

select tests.as_user(tests.uid(2));
select throws_ok($$ select public.create_tournament((select g from ctx), 'X', 'league', '[{"name":"a","members":[]},{"name":"b","members":[]}]', '[]') $$,
  '42501', null, 'yalnızca yönetici turnuva kurar');
select throws_ok($$ select public.set_fixture_result((select id from public.tournament_fixtures where tournament_id = (select t from ctx) and round = 1), 2, 1, null) $$,
  '42501', null, 'yalnızca yönetici skor girer');
select is((select count(*)::int from public.tournament_fixtures where tournament_id = (select t from ctx)), 3, 'grup üyesi fikstürü görür');

select tests.as_user(tests.uid(1));
select throws_ok($$ select public.create_tournament((select g from ctx), 'X', 'league',
  jsonb_build_array(jsonb_build_object('name','a','members',jsonb_build_array(tests.uid(5))), jsonb_build_object('name','b','members','[]'::jsonb)), '[]') $$,
  'not_member', 'gruptan olmayan takıma eklenemez');
select throws_ok($$ select public.create_tournament((select g from ctx), 'X', 'league',
  jsonb_build_array(jsonb_build_object('name','a','members',jsonb_build_array(tests.uid(1))), jsonb_build_object('name','b','members',jsonb_build_array(tests.uid(1)))), '[]') $$,
  'duplicate_member', 'bir oyuncu iki takımda olamaz');
select lives_ok($$ select public.set_fixture_result((select id from public.tournament_fixtures where tournament_id = (select t from ctx) and round = 1), 2, 1, null) $$,
  'yönetici skor girer');

-- eleme: 3 takım, 4'lük tablo, takım 0 bay geçer ve finale yerleşir
update ctx set k = public.create_tournament((select g from ctx), 'Kupa', 'knockout',
  '[{"name":"A","members":[]},{"name":"B","members":[]},{"name":"C","members":[]}]'::jsonb,
  '[{"round":1,"slot":0,"home":0,"away":null},{"round":1,"slot":1,"home":1,"away":2},{"round":2,"slot":0,"home":null,"away":null}]'::jsonb);
select is((select (select name from public.tournament_teams where id = f.home_team) from public.tournament_fixtures f
  where f.tournament_id = (select k from ctx) and round = 2), 'A', 'bay geçen takım bir üst tura çıkar');
select throws_ok($$ select public.set_fixture_result((select id from public.tournament_fixtures where tournament_id = (select k from ctx) and round = 1 and slot = 1), 1, 1, null) $$,
  'winner_required', 'elemede beraberlikte kazanan seçilmeli');
select lives_ok($$ select public.set_fixture_result((select f.id from public.tournament_fixtures f where f.tournament_id = (select k from ctx) and round = 1 and slot = 1), 1, 1,
  (select id from public.tournament_teams where tournament_id = (select k from ctx) and name = 'C')) $$, 'penaltıyla kazanan seçilir');
select is((select (select name from public.tournament_teams where id = f.away_team) from public.tournament_fixtures f
  where f.tournament_id = (select k from ctx) and round = 2), 'C', 'kazanan finale yerleşir');

select * from finish();
rollback;
