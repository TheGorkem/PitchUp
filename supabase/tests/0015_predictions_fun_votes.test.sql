begin;
\ir _helpers.psql
select plan(31);
select tests.make_users(8);
create temp table ctx (g uuid, m uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(8);
update ctx set m = tests.make_match(g, 5);
-- U6 seyirci, U7 gelmiyor, U8 grupta ama maçta değil
insert into public.match_participants (match_id, user_id, role, attendance) select m, tests.uid(6), 'spectator', 'going' from ctx;
insert into public.match_participants (match_id, user_id, role, attendance) select m, tests.uid(7), 'player', 'not_going' from ctx;
insert into public.match_participants (match_id, guest_name, role, attendance) select m, 'Misafir', 'guest', 'going' from ctx;

-- ===== Maç öncesi tahminler =====
select tests.as_user(tests.uid(1));
select lives_ok($$select public.save_predictions((select m from ctx), jsonb_build_object(tests.pid(2), 2, tests.pid(3), 1), tests.pid(2))$$,
  'oyuncu gol ve forma golü tahmini kaydeder');
select is(public.match_predictions((select m from ctx))->'mine'->'goals'->>(tests.pid(2)::text), '2', 'kendi gol tahminini görür');
select is(public.match_predictions((select m from ctx))->'mine'->>'forma', tests.pid(2)::text, 'kendi forma tahminini görür');
select is(public.match_predictions((select m from ctx))->'crowd', 'null'::jsonb, 'maç başlamadan başkalarının tahminleri gizli');
select is((public.match_predictions((select m from ctx))->>'open')::boolean, true, 'tahminler açık');
select lives_ok($$select public.save_predictions((select m from ctx), jsonb_build_object(tests.pid(3), 3), null)$$, 'tahminini değiştirebilir');
select is(public.match_predictions((select m from ctx))->'mine', jsonb_build_object('goals', jsonb_build_object(tests.pid(3), 3), 'forma', null),
  'yeni tahmin eskisinin yerine geçer');
select lives_ok($$select public.save_predictions((select m from ctx), jsonb_build_object(tests.pid(3), 3, tests.pid(1), 4), null)$$, 'kendine de gol tahmini yapabilir');
select throws_ok($$select public.save_predictions((select m from ctx), jsonb_build_object(tests.pid(2), 10), null)$$, 'P0001', 'bad_value', 'gol tahmini 0–9');
select throws_ok($$select public.save_predictions((select m from ctx), jsonb_build_object(gen_random_uuid(), 1), null)$$, 'P0001', 'not_rateable', 'maçta olmayana tahmin yapılamaz');
select throws_ok($$select public.save_predictions((select m from ctx), '{}', (select id from public.match_participants where user_id = tests.uid(7)))$$,
  'P0001', 'not_rateable', 'gelmeyen oyuncu forma golü adayı olamaz');
select lives_ok($$select public.save_predictions((select m from ctx), jsonb_build_object(tests.pid(3), 3, tests.pid(1), 4, (select id from public.match_participants where guest_name = 'Misafir'), 1), null)$$,
  'misafire tahmin yapılabilir');
select tests.as_user(tests.uid(6));
select lives_ok($$select public.save_predictions((select m from ctx), jsonb_build_object(tests.pid(3), 2), tests.pid(3))$$, 'seyirci de tahmin yapar');
select tests.as_user(tests.uid(8));
select throws_ok($$select public.save_predictions((select m from ctx), '{}', null)$$, '42501', null, 'maçta olmayan tahmin yapamaz');
select isnt(public.match_predictions((select m from ctx)), null, 'grup üyesi tahmin özetini okuyabilir');
select tests.as_user(tests.uid(2));
select public.save_predictions((select m from ctx), jsonb_build_object(tests.pid(3), 3), tests.pid(3));

-- maç başladı
select tests.as_postgres();
update public.matches set starts_at = now() - interval '5 minutes', status = 'live', started_at = now() where id = (select m from ctx);
select tests.as_user(tests.uid(1));
select throws_ok($$select public.save_predictions((select m from ctx), '{}', null)$$, 'P0001', 'predictions_closed', 'maç başlayınca tahmin kapanır');
select is((public.match_predictions((select m from ctx))->'crowd'->'goals'->>(tests.pid(3)::text))::numeric, 2.67::numeric,
  'maç başlayınca ortalama gol tahmini görünür');
select is((public.match_predictions((select m from ctx))->'crowd'->'forma'->>(tests.pid(3)::text))::int, 2, 'forma golü oyları sayılır');
select is((public.match_predictions((select m from ctx))->>'voters')::int, 3, 'tahmin yapan kişi sayısı');

-- forma golünü yönetici işaretler; skor kesinleşince puan tablosu
select throws_ok($$select public.set_forma_goal((select m from ctx), tests.pid(3))$$, 'P0001', 'match_not_ended', 'maç bitmeden forma golü işaretlenmez');
select tests.as_postgres();
update public.matches set status = 'ended', ended_at = now(), score_state = 'confirmed', score_confirmed_at = now() where id = (select m from ctx);
insert into public.match_stat_lines (match_id, participant_id, goals) select m, tests.pid(3), 3 from ctx;
insert into public.match_stat_lines (match_id, participant_id, goals) select m, tests.pid(1), 4 from ctx;
select tests.as_user(tests.uid(2));
select throws_ok($$select public.set_forma_goal((select m from ctx), tests.pid(3))$$, '42501', null, 'forma golünü sadece yönetici işaretler');
select tests.as_user(tests.uid(1));
select lives_ok($$select public.set_forma_goal((select m from ctx), tests.pid(3))$$, 'yönetici forma golünü işaretler');
select is(public.match_predictions((select m from ctx))->>'forma_answer', tests.pid(3)::text, 'forma golü cevabı görünür');
-- U1: pid3=3 doğru (1) + pid1=4 doğru (1) + misafir=1 yanlış, forma yok -> 2
-- U2: pid3=3 doğru (1) + forma doğru (3) -> 4 ; U6: pid3=2 yanlış + forma doğru -> 3
select is(public.match_predictions((select m from ctx))->'leaderboard',
  jsonb_build_array(
    jsonb_build_object('user_id', tests.uid(2), 'name', 'U2', 'points', 4),
    jsonb_build_object('user_id', tests.uid(6), 'name', 'U6', 'points', 3),
    jsonb_build_object('user_id', tests.uid(1), 'name', 'U1', 'points', 2)),
  'skor kesinleşince tahmin puan tablosu: tam isabet 1, forma golü 3 puan');

-- ===== Maç sonu eğlence oyları =====
select tests.as_user(tests.uid(1));
select lives_ok($$select public.submit_fun_votes((select m from ctx), jsonb_build_object('balon', tests.pid(2), 'ayaksiz', tests.pid(4)))$$,
  'oyuncu eğlence oylarını verir');
select is(public.my_fun_votes((select m from ctx)), jsonb_build_object('balon', tests.pid(2), 'ayaksiz', tests.pid(4)), 'kendi oylarını görür');
select throws_ok($$select public.submit_fun_votes((select m from ctx), jsonb_build_object('kral', tests.pid(2)))$$, 'P0001', 'bad_category', 'bilinmeyen kategori');
select throws_ok($$select public.submit_fun_votes((select m from ctx), jsonb_build_object('surpriz', tests.pid(1)))$$, 'P0001', 'self_rating', 'kendine oy veremez');
select tests.as_user(tests.uid(2));
select public.submit_fun_votes((select m from ctx), jsonb_build_object('balon', tests.pid(3), 'surpriz', tests.pid(5)));
select tests.as_user(tests.uid(3));
select public.submit_fun_votes((select m from ctx), jsonb_build_object('balon', tests.pid(2)));
select public.submit_mvp_vote((select m from ctx), tests.pid(4));
select tests.as_user(tests.uid(6));
select throws_ok($$select public.submit_fun_votes((select m from ctx), jsonb_build_object('balon', tests.pid(2)))$$, '42501', null, 'seyirci oy veremez');
select tests.as_user(tests.uid(1));
select is((select count(*)::int from public.match_awards((select m from ctx))), 0, 'ödüller maç kesinleşmeden gizli');
select tests.as_postgres();
select public._finalize_match((select m from ctx), '[]', true, tests.pid(4));
select tests.as_user(tests.uid(8));
select results_eq($$select category, nominee_participant_id, votes from public.match_awards((select m from ctx)) order by category, nominee_participant_id$$,
  $$values ('ayaksiz'::text, tests.pid(4), 1), ('balon', tests.pid(2), 2), ('mvp', tests.pid(4), 1), ('surpriz', tests.pid(5), 1)$$,
  'kesinleşince her kategorinin birincisi ve oy sayısı görünür (grup üyesine)');
select * from finish();
rollback;
