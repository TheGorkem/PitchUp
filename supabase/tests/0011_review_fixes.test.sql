begin;
\ir _helpers.psql
select plan(15);
select tests.make_users(10);
create temp table ctx (g uuid, m uuid, m2 uuid, m3 uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(10);
update ctx set m = tests.make_match(g, 4);

-- 1) maç bittikten sonra ulaşan çevrimdışı gol, 24 saat içinde skoru tutan kişiden kabul edilir
update public.matches set status = 'ended', score_state = 'confirmed', started_at = now() - interval '2 hours', ended_at = now() - interval '1 hour', score_confirmed_at = now() - interval '1 hour' where id = (select m from ctx);
select tests.as_user(tests.uid(1));
select lives_ok($$select public.record_goal('70000000-0000-0000-0000-000000000001', (select m from ctx), 'A', tests.pid(2), null, null, false, 30)$$,
  'bitmiş maça geç ulaşan gol skoru tutandan kabul edilir');
select lives_ok($$select public.delete_goal('70000000-0000-0000-0000-000000000001')$$, 'geç ulaşan geri alma kabul edilir');
select tests.as_user(tests.uid(2));
select throws_ok($$select public.record_goal('70000000-0000-0000-0000-000000000002', (select m from ctx), 'A', tests.pid(2), null, null, false, 30)$$,
  '42501', null, 'skoru tutmayan bitmiş maça gol giremez');
select tests.as_postgres();
update public.matches set ended_at = now() - interval '25 hours', score_confirmed_at = now() - interval '25 hours' where id = (select m from ctx);
select tests.as_user(tests.uid(1));
select throws_ok($$select public.record_goal('70000000-0000-0000-0000-000000000003', (select m from ctx), 'A', tests.pid(2), null, null, false, 30)$$,
  'P0001', 'match_not_live', '24 saat geçince gol girilemez');
select tests.as_postgres();

-- 2) 4'ten az puancı: tek tek puanlar ve MVP saklanmaz
select public._finalize_match((select m from ctx),
  jsonb_build_array(jsonb_build_object('participant_id', tests.pid(2), 'score', 9.0, 'rater_count', 1)), false, tests.pid(2));
select is((select count(*)::int from public.match_player_scores where match_id = (select m from ctx)), 0, 'az puancılı maçta puan satırı yok');
select is((select status::text from public.matches where id = (select m from ctx)), 'finalized', 'maç yine de kesinleşir');
select tests.as_user(tests.uid(2));
select throws_ok($$select rater_count from public.match_player_scores limit 1$$, '42501', null, 'puancı sayısı istemciye kapalı');
select lives_ok($$select score, is_mvp, counts_for_rating from public.match_player_scores limit 1$$, 'puan sütunları okunur');
select tests.as_postgres();

-- 4) kişi sayısı değişince kadro sınırı korunur (8 gelen, 2 yedek; 4'er kişilik)
update ctx set m2 = tests.make_match(g, 0);
insert into public.match_participants (match_id, user_id, role, attendance, responded_at)
  select m2, tests.uid(i), 'player', case when i <= 8 then 'going' else 'waitlist' end::public.attendance, now() + make_interval(secs => i)
  from ctx, generate_series(1, 10) i;
select tests.as_user(tests.uid(1));
select throws_ok($$select public.update_match((select m2 from ctx), 'Saha', null, null, now() + interval '1 day', now() + interval '1 day 1 hour', 3, null)$$,
  'P0001', 'capacity_below_going', 'gelen sayısının altına düşürülemez');
select lives_ok($$select public.update_match((select m2 from ctx), 'Saha', null, null, now() + interval '1 day', now() + interval '1 day 1 hour', 5, null)$$,
  'kişi sayısı artırılabilir');
select tests.as_postgres();
select is((select count(*)::int from public.match_participants where match_id = (select m2 from ctx) and attendance = 'going'), 10,
  'artınca yedekler kadroya girer');
select is((select count(*)::int from public.notifications where kind = 'promoted' and payload->>'match_id' = (select m2::text from ctx)), 2,
  'kadroya girenlere bildirim');

-- 5) hesap silme: goller ve puanlar kalır, kişi adsızlaşır
update ctx set m3 = gen_random_uuid();
insert into public.matches (id, group_id, created_by, venue_name, starts_at, ends_at, players_per_team) select m3, g, tests.uid(1), $$S$$, now() + interval $$2 days$$, now() + interval $$2 days 1 hour$$, 4 from ctx;
insert into public.match_participants (id, match_id, user_id, role, attendance) select $$40000000-0000-0000-0000-0000000000b5$$, m3, tests.uid(5), $$player$$, $$going$$ from ctx;
insert into public.goal_events (id, match_id, team, scorer_id) select $$70000000-0000-0000-0000-000000000009$$, m3, $$A$$, $$40000000-0000-0000-0000-0000000000b5$$ from ctx;
select tests.as_user(tests.uid(5));
select public.delete_my_account();
select tests.as_postgres();
select is((select (user_id is null and role = 'guest' and guest_name is not null) from public.match_participants where id = $$40000000-0000-0000-0000-0000000000b5$$), true,
  'silinen hesabın maç kaydı adsız misafire döner');
select is((select count(*)::int from public.goal_events where id = '70000000-0000-0000-0000-000000000009'), 1, 'golü silinmez');
select is((select count(*)::int from auth.users where id = tests.uid(5)), 0, 'hesap silinir');
select * from finish();
rollback;
