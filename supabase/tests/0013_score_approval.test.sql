begin;
\ir _helpers.psql
select plan(22);
select tests.make_users(7); -- U7 grupta değil
create temp table ctx (g uuid, m uuid, m2 uuid, m3 uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(6);
update ctx set m = tests.make_match(g, 6);
update public.match_participants set team = case when id in (tests.pid(1), tests.pid(2), tests.pid(3)) then 'A' else 'B' end::public.team_side
  where match_id = (select m from ctx);
create temp table lines as select jsonb_build_array(
  jsonb_build_object('participant_id', tests.pid(1), 'goals', 2, 'assists', 0, 'key_passes', 1),
  jsonb_build_object('participant_id', tests.pid(2), 'goals', 0, 'assists', 2, 'key_passes', 0),
  jsonb_build_object('participant_id', tests.pid(4), 'goals', 1, 'assists', 0, 'key_passes', 0)) as v;
grant all on lines to authenticated;

select tests.as_user(tests.uid(1));
select throws_ok($$select public.submit_score((select m from ctx), (select v from lines))$$, 'P0001', 'match_not_started', 'maç başlamadan skor girilemez');
select tests.as_postgres();
update public.matches set starts_at = now() - interval '2 hours', ends_at = now() - interval '1 hour' where id = (select m from ctx);

select tests.as_user(tests.uid(2));
select throws_ok($$select public.submit_score((select m from ctx), (select v from lines))$$, '42501', null, 'organizatör olmayan skor giremez');
select tests.as_user(tests.uid(1));
select throws_ok($$select public.submit_score((select m from ctx), jsonb_build_array(
  jsonb_build_object('participant_id', tests.pid(1), 'goals', 1, 'assists', 0, 'key_passes', 0),
  jsonb_build_object('participant_id', tests.pid(2), 'goals', 0, 'assists', 2, 'key_passes', 0)))$$,
  'P0001', 'assists_exceed_goals', 'takımın asisti golünden fazla olamaz');
select throws_ok($$select public.submit_score((select m from ctx), jsonb_build_array(
  jsonb_build_object('participant_id', gen_random_uuid(), 'goals', 1, 'assists', 0, 'key_passes', 0)))$$,
  'P0001', 'not_on_team', 'takımda olmayan oyuncuya gol yazılamaz');

select lives_ok($$select public.submit_score((select m from ctx), (select v from lines))$$, 'organizatör skoru girer');
select tests.as_postgres();
select is((select (score_a, score_b, score_state, score_version, status::text) from public.matches where id = (select m from ctx)),
  (2, 1, 'pending'::text, 1, 'ended'::text), 'skor gollerden hesaplanır, onay bekler');
select is((select count(*)::int from public.notifications where kind = 'score_pending'), 5, 'diğer 5 oyuncuya onay isteği');

select tests.as_user(tests.uid(2));
select throws_ok($$select public.submit_ratings((select m from ctx), jsonb_build_array(jsonb_build_object('ratee_participant_id', tests.pid(3), 'score', 7)))$$,
  'P0001', 'rating_window_closed', 'skor onaylanmadan puanlama açılmaz');
select lives_ok($$select public.respond_score((select m from ctx), false, 'Golü ben attım')$$, 'oyuncu itiraz eder');
select tests.as_postgres();
select is((select count(*)::int from public.notifications where kind = 'score_disputed' and user_id = tests.uid(1)), 1, 'organizatöre itiraz bildirimi');
select tests.as_user(tests.uid(1));
select throws_ok($$select public.respond_score((select m from ctx), true, null)$$, '42501', null, 'skoru giren kendi skorunu onaylayamaz');

-- düzenleme onayları sıfırlar
select public.submit_score((select m from ctx), (select v from lines));
select tests.as_postgres();
select is((select (score_version, (select count(*)::int from public.score_approvals where match_id = (select m from ctx))) from public.matches where id = (select m from ctx)),
  (2, 0), 'düzenlenince sürüm artar, onaylar sıfırlanır');

select tests.as_user(tests.uid(2)); select public.respond_score((select m from ctx), true, null);
select tests.as_user(tests.uid(3)); select public.respond_score((select m from ctx), true, null);
select tests.as_postgres();
select is((select score_state from public.matches where id = (select m from ctx)), 'pending', '5 kişiden 2 onay yetmez');
select tests.as_user(tests.uid(4)); select public.respond_score((select m from ctx), true, null);
select tests.as_postgres();
select is((select score_state from public.matches where id = (select m from ctx)), 'confirmed', 'yarıdan fazlası (3/5) onaylayınca kesinleşir');
select is((select count(*)::int from public.notifications where kind = 'rating_open' and payload->>'match_id' = (select m::text from ctx)), 6,
  'kesinleşince oynayan herkese puanlama bildirimi');
select tests.as_user(tests.uid(2));
select lives_ok($$select public.submit_ratings((select m from ctx), jsonb_build_array(jsonb_build_object('ratee_participant_id', tests.pid(3), 'score', 7)))$$,
  'skor kesinleşince puanlama açılır');
select tests.as_user(tests.uid(1));
select throws_ok($$select public.submit_score((select m from ctx), (select v from lines))$$, 'P0001', 'score_confirmed', 'kesinleşen skor değiştirilemez');
select tests.as_user(tests.uid(5));
select is((select count(*)::int from public.match_stat_lines where match_id = (select m from ctx)), 3, 'grup üyesi istatistik satırlarını görür');
select is((select count(*)::int from public.score_approvals where match_id = (select m from ctx)), 3, 'grup üyesi onay durumunu görür');
select tests.as_user(tests.uid(7));
select is((select count(*)::int from public.match_stat_lines where match_id = (select m from ctx)), 0, 'grup dışı göremez');

-- 48 saat itirazsız bekleyen skor kendiliğinden kesinleşir; itirazlı beklemeye devam eder
select tests.as_postgres();
update ctx set m2 = gen_random_uuid(), m3 = gen_random_uuid();
insert into public.matches (id, group_id, created_by, venue_name, starts_at, ends_at, players_per_team, status, ended_at, score_state, score_version, score_submitted_at, score_submitted_by)
  select x, g, tests.uid(1), 'S', now() - interval '3 days', now() - interval '3 days' + interval '1 hour', 4, 'ended', now() - interval '3 days', 'pending', 1, now() - interval '49 hours', tests.uid(1)
  from ctx, unnest(array[m2, m3]) x;
insert into public.match_participants (id, match_id, user_id, role, attendance) select '40000000-0000-0000-0000-0000000000c2', m3, tests.uid(2), 'player', 'going' from ctx;
insert into public.score_approvals (match_id, participant_id, version, decision) select m3, '40000000-0000-0000-0000-0000000000c2', 1, 'dispute' from ctx;
select public._auto_end_matches();
select is((select score_state from public.matches where id = (select m2 from ctx)), 'confirmed', '48 saat itirazsız skor kesinleşir');
select is((select score_state from public.matches where id = (select m3 from ctx)), 'pending', 'itirazlı skor beklemede kalır');
select * from finish();
rollback;
