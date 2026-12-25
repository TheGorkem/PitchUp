begin;
\ir _helpers.psql
select plan(12);
select tests.make_users(9);
create temp table ctx (g uuid, m uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(9);
update ctx set m = tests.make_match(g, 8);
-- U1..U4 A takımında, U5..U8 B takımında
update public.match_participants set team = case when user_id in (tests.uid(1), tests.uid(2), tests.uid(3), tests.uid(4)) then 'A'::public.team_side else 'B'::public.team_side end
  where match_id = (select m from ctx);
-- misafir (hesabı yok)
insert into public.match_participants (id, match_id, guest_name, role, attendance) select '40000000-0000-0000-0000-000000000099', m, 'Misafir', 'guest', 'going' from ctx;

select has_column('public', 'matches', 'captain_a', 'maçta A takımı kaptanı alanı var');

select tests.as_user(tests.uid(3));
select throws_ok($$select public.set_captains((select m from ctx), tests.pid(2), tests.pid(6))$$, '42501', null, 'yönetici olmayan kaptan seçemez');

select tests.as_user(tests.uid(1));
select throws_ok($$select public.set_captains((select m from ctx), '40000000-0000-0000-0000-000000000099', tests.pid(6))$$, 'P0001', 'captain_needs_account', 'misafir kaptan olamaz');
select throws_ok($$select public.set_captains((select m from ctx), tests.pid(2), tests.pid(2))$$, 'P0001', 'same_captain', 'iki takıma aynı kaptan olmaz');
select lives_ok($$select public.set_captains((select m from ctx), tests.pid(2), tests.pid(6))$$, 'yönetici iki kaptan seçer');
select tests.as_postgres();
select is((select team::text from public.match_participants where id = tests.pid(6)), 'B', 'B kaptanı B takımında');
select is((select count(*)::int from public.notifications where kind = 'captain'), 2, 'iki kaptana bildirim gider');

-- U2 (A kaptanı) kendi takımını dizer
select tests.as_user(tests.uid(2));
select lives_ok($$select public.save_my_team((select m from ctx), 'custom',
  jsonb_build_array(jsonb_build_object('participant_id', tests.pid(1), 'slot', 'gk'), jsonb_build_object('participant_id', tests.pid(2), 'slot', 'c:0.50:0.30')))$$,
  'kaptan kendi takımının dizilişini kaydeder');
select tests.as_postgres();
select is((select formation_a || '|' || coalesce(formation_b, '-') from public.matches where id = (select m from ctx)), 'custom|-', 'yalnızca A dizilişi değişir');
select is((select slot from public.match_participants where id = tests.pid(2)), 'c:0.50:0.30', 'kaptanın yeri kaydedildi');

select tests.as_user(tests.uid(2));
select throws_ok($$select public.save_my_team((select m from ctx), '2-1', jsonb_build_array(jsonb_build_object('participant_id', tests.pid(5), 'slot', 'gk')))$$,
  'P0001', 'not_in_team', 'kaptan rakip takımın oyuncusunu dizemez');

select tests.as_user(tests.uid(3));
select throws_ok($$select public.save_my_team((select m from ctx), '2-1', '[]'::jsonb)$$, 'P0001', 'not_captain', 'kaptan olmayan dizemez');

select * from finish();
rollback;
