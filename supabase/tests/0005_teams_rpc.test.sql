begin;
\ir _helpers.psql
select plan(6);
select tests.make_users(9);
create temp table ctx (g uuid, m uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(9);
update ctx set m = tests.make_match(g, 8);
-- U9 seyirci
insert into public.match_participants (id, match_id, user_id, role, attendance) select '40000000-0000-0000-0000-000000000009', m, tests.uid(9), 'spectator', 'going' from ctx;

create temp table a as select jsonb_agg(jsonb_build_object('participant_id', tests.pid(i), 'team', case when i <= 4 then 'A' else 'B' end, 'slot', case when i in (1,5) then 'gk' else 'l0-' || i end)) j from generate_series(1, 8) i;
grant select on a to authenticated;

select tests.as_user(tests.uid(3));
select throws_ok($$select public.save_teams((select m from ctx), (select j from a), '2-1', '2-1')$$, '42501', null, 'yönetici olmayan üye takım kuramaz');

select tests.as_user(tests.uid(1));
select throws_ok($$select public.save_teams((select m from ctx), '[{"participant_id":"40000000-0000-0000-0000-000000000009","team":"A","slot":"gk"}]'::jsonb, '2-1', '2-1')$$, 'P0001', 'not_a_player', 'seyirci takıma giremez');
select lives_ok($$select public.save_teams((select m from ctx), (select j from a), '2-1', '1-2')$$, 'oluşturan takımları kaydeder');
select tests.as_postgres();
select is((select count(*)::int from public.match_participants where match_id = (select m from ctx) and team = 'A'), 4, 'A takımında 4 kişi');
select is((select count(*)::int from public.notifications where kind = 'teams_final'), 8, 'kadrodaki 8 oyuncuya bildirim');
update public.matches set teams_locked = true where id = (select m from ctx);
select tests.as_user(tests.uid(1));
select throws_ok($$select public.save_teams((select m from ctx), (select j from a), '2-1', '2-1')$$, 'P0001', 'teams_locked', 'kilitliyken değiştirilemez');
select * from finish();
rollback;
