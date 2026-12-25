begin;
\ir _helpers.psql
select plan(46);
select tests.make_users(7);
create temp table ctx (g uuid, m uuid, c uuid, c2 uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(6);
update ctx set m = tests.make_match(g, 5);
insert into public.match_participants (match_id, guest_name, role, attendance) select m, 'Misafir', 'guest', 'going' from ctx;
-- U6 grupta ama maçta değil, U7 grupta değil

select tests.as_user(tests.uid(1));
select throws_ok($$select public.save_excuse((select m from ctx), 'Rüzgar')$$, 'P0001', 'match_not_ended', 'maç bitmeden bahane yok');
select throws_ok($$select public.open_case((select m from ctx), tests.pid(2), 'Kaleci uyudu')$$, 'P0001', 'court_closed', 'maç bitmeden dava yok');
select tests.as_postgres();
update public.matches set status = 'ended', starts_at = now() - interval '2 hours', ends_at = now() - interval '1 hour', ended_at = now(),
  score_state = 'confirmed', score_confirmed_at = now() where id = (select m from ctx);

-- ===== Rozet oyları =====
select tests.as_user(tests.uid(1));
select lives_ok($$select public.submit_fun_votes((select m from ctx), jsonb_build_object('oksijen', tests.pid(2), 'direk', tests.pid(3), 'rezil', tests.pid(2), 'kurtarici', 'direk', 'balon', tests.pid(4)))$$,
  'rozet, rezil ve kurtarıcı oyu verilir; kurtarıcı direk olabilir');
select is(public.my_fun_votes((select m from ctx))->>'kurtarici', 'direk', 'direk oyu geri okunur');
select throws_ok($$select public.submit_fun_votes((select m from ctx), jsonb_build_object('rezil', 'direk'))$$, '22P02', null, 'direk yalnızca kurtarıcı olabilir');
select throws_ok($$select public.submit_fun_votes((select m from ctx), jsonb_build_object('oksijen', tests.pid(1)))$$, 'P0001', 'self_rating', 'kendine rozet yok');
select throws_ok($$select public.submit_fun_votes((select m from ctx), jsonb_build_object('uydurma', tests.pid(2)))$$, 'P0001', 'bad_category', 'bilinmeyen rozet');
select tests.as_user(tests.uid(3));
select public.submit_fun_votes((select m from ctx), jsonb_build_object('oksijen', tests.pid(2), 'rezil', tests.pid(2), 'kurtarici', 'direk'));
select is((select count(*)::int from public.badge_collection((select g from ctx), tests.uid(2))), 0, 'kesinleşmeden koleksiyon boş');
select tests.as_postgres();
select public._finalize_match((select m from ctx), '[]', true, null);
select tests.as_user(tests.uid(6));
select results_eq($$select category, nominee_participant_id, votes from public.match_awards((select m from ctx)) order by category$$,
  $$values ('balon'::text, tests.pid(4), 1), ('kurtarici', null::uuid, 2), ('oksijen', tests.pid(2), 2), ('rezil', tests.pid(2), 2)$$,
  'rozet en az 2 oy ister (direk rozeti 1 oyda kaldı), eski kategoriler 1 oyla da verilir');
select results_eq($$select badge, times from public.badge_collection((select g from ctx), tests.uid(2))$$, $$values ('oksijen'::text, 1)$$, 'koleksiyonda yalnız rozetler');
select tests.as_user(tests.uid(7));
select is((select count(*)::int from public.badge_collection((select g from ctx), tests.uid(2))), 0, 'grup dışından koleksiyon görünmez');
select is((select count(*)::int from public.match_awards((select m from ctx))), 0, 'grup dışından ödüller görünmez');

-- ===== Bahaneler =====
select throws_ok($$select public.save_excuse((select m from ctx), 'x')$$, '42501', null, 'oynamayan bahane yazamaz');
select tests.as_user(tests.uid(2));
select lives_ok($$select public.save_excuse((select m from ctx), '  Rüzgar ters esti ')$$, 'bahane yazılır');
select public.save_excuse((select m from ctx), 'Hakem kör');
select results_eq($$select participant_id, body from public.list_excuses((select m from ctx))$$, $$values (tests.pid(2), 'Hakem kör'::text)$$, 'yeni bahane eskisinin yerine geçer');
select throws_ok($$select public.save_excuse((select m from ctx), repeat('a', 141))$$, 'P0001', 'bad_text', 'en fazla 140 karakter');
select public.save_excuse((select m from ctx), ' ');
select is((select count(*)::int from public.list_excuses((select m from ctx))), 0, 'boş metin bahaneyi siler');
select public.save_excuse((select m from ctx), 'Hakem kör');
select tests.as_user(tests.uid(7));
select is((select count(*)::int from public.list_excuses((select m from ctx))), 0, 'grup dışı bahaneleri görmez');
select throws_ok($$select * from public.match_excuses$$, '42501', null, 'tablo doğrudan okunamaz');

-- ===== Mahkeme =====
select throws_ok($$select public.match_court((select m from ctx))$$, '42501', null, 'grup dışı mahkemeyi görmez');
select tests.as_user(tests.uid(6));
select throws_ok($$select public.open_case((select m from ctx), tests.pid(2), 'Kaleci uyudu')$$, '42501', null, 'oynamayan dava açamaz');
select tests.as_user(tests.uid(1));
select throws_ok($$select public.open_case((select m from ctx), tests.pid(1), 'Kaleci uyudu')$$, 'P0001', 'self_accuse', 'kendine dava açamaz');
select throws_ok($$select public.open_case((select m from ctx), (select id from public.match_participants where guest_name = 'Misafir'), 'Kaleci uyudu')$$,
  'P0001', 'not_accusable', 'misafire dava açılmaz');
select throws_ok($$select public.open_case((select m from ctx), tests.pid(2), ' a ')$$, 'P0001', 'bad_text', 'suçlama boş olamaz');
update ctx set c = public.open_case(m, tests.pid(2), 'Bu golde kaleci uyudu');
update ctx set c2 = public.open_case(m, tests.pid(3), 'Şu pas verilmez miydi?');
select throws_ok($$select public.open_case((select m from ctx), tests.pid(4), 'Üçüncü')$$, 'P0001', 'too_many_cases', 'maç başına en çok 2 dava');
select throws_ok($$select public.vote_case((select c from ctx), 'suclu')$$, '42501', null, 'davacı jüri olamaz');
select throws_ok($$select public.start_defense((select c from ctx))$$, '42501', null, 'savunmayı yalnız sanık başlatır');
select tests.as_postgres();
select is((select count(*)::int from public.notifications where kind = 'court_accused' and user_id = tests.uid(2)), 1, 'sanığa bildirim gider');

select tests.as_user(tests.uid(2));
select throws_ok($$select public.submit_defense((select c from ctx), 'Zemin kaydı')$$, 'P0001', 'defense_time_over', 'süre başlamadan savunma yok');
select is(public.start_defense((select c from ctx)), 30, 'savunma 30 saniye');
select lives_ok($$select public.submit_defense((select c from ctx), 'Ayakkabı yeniydi, zemin kaydı')$$, 'savunma verilir');
select throws_ok($$select public.submit_defense((select c from ctx), 'Bir daha')$$, 'P0001', 'already_defended', 'tek savunma hakkı');
select throws_ok($$select public.vote_case((select c from ctx), 'beraat')$$, '42501', null, 'sanık oy veremez');
-- süresi geçen savunma
select tests.as_postgres();
update public.court_cases set defense_started_at = now() - interval '40 seconds' where id = (select c2 from ctx);
select tests.as_user(tests.uid(3));
select is(public.start_defense((select c2 from ctx)), 0, 'ikinci başlatma süreyi yenilemez');
select throws_ok($$select public.submit_defense((select c2 from ctx), 'Geç kaldım')$$, 'P0001', 'defense_time_over', 'süre dolunca savunma alınmaz');

-- jüri
select public.vote_case((select c from ctx), 'beraat');
select public.vote_case((select c from ctx), 'suclu');
select tests.as_user(tests.uid(6));
select lives_ok($$select public.vote_case((select c from ctx), 'suclu')$$, 'maçta olmayan grup üyesi jüri olur');
select throws_ok($$select public.vote_case((select c from ctx), 'idam')$$, 'P0001', 'bad_verdict', 'bilinmeyen karar');
select tests.as_user(tests.uid(4));
select public.vote_case((select c from ctx), 'acidim');
select is((select x - 'closes_at' - 'defense_left' from jsonb_array_elements(public.match_court((select m from ctx))) x where x->>'id' = (select c::text from ctx)),
  jsonb_build_object('id', (select c from ctx), 'accuser', tests.pid(1), 'accused', tests.pid(2), 'charge', 'Bu golde kaleci uyudu', 'open', true,
    'role', 'jury', 'can_delete', false, 'defense', 'Ayakkabı yeniydi, zemin kaydı', 'defense_state', 'given', 'votes', 3, 'mine', 'acidim',
    'tally', null, 'verdict', null), 'dava sürerken yalnız oy sayısı ve kendi oyum görünür');
select throws_ok($$select public.delete_case((select c from ctx))$$, '42501', null, 'jüri davayı silemez');
select tests.as_postgres();
update public.court_cases set closes_at = now() - interval '1 second';
select tests.as_user(tests.uid(4));
select throws_ok($$select public.vote_case((select c from ctx), 'suclu')$$, 'P0001', 'case_closed', 'kapanan davada oy yok');
select is((select x->'tally' from jsonb_array_elements(public.match_court((select m from ctx))) x where x->>'id' = (select c::text from ctx)),
  '{"suclu": 2, "beraat": 0, "acidim": 1}'::jsonb, 'kapanınca dağılım görünür');
select is((select x->>'verdict' from jsonb_array_elements(public.match_court((select m from ctx))) x where x->>'id' = (select c::text from ctx)), 'suclu', 'çoğunluk suçlu dedi');
select is((select (x->>'verdict') || '/' || (x->>'defense_state') from jsonb_array_elements(public.match_court((select m from ctx))) x where x->>'id' = (select c2::text from ctx)),
  'beraat/missed', 'oy yoksa beraat, savunma kaçtı');
select tests.as_user(tests.uid(1));
select lives_ok($$select public.delete_case((select c2 from ctx))$$, 'yönetici davayı siler');

-- hesap silme
select tests.as_user(tests.uid(2));
select public.delete_my_account();
select tests.as_postgres();
select is((select count(*)::int from public.match_excuses where match_id = (select m from ctx)), 0, 'hesap silinince bahanesi silinir');
select is((select defense from public.court_cases where id = (select c from ctx)), null, 'hesap silinince savunması silinir');
select * from finish();
rollback;
