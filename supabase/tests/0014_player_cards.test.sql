begin;
\ir _helpers.psql
select plan(24);
select tests.make_users(7); -- U7 grupta değil
create temp table ctx (g uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(6);
create temp table card as select jsonb_build_object('position', 'fwd', 'pace', 80, 'stamina', 70, 'shooting', 85,
  'finishing', 90, 'passing', 60, 'defending', 40) as v;
grant all on card to authenticated;

-- kartı kaydetme
select tests.as_user(tests.uid(7));
select throws_ok($$select public.save_my_card((select g from ctx), (select v from card))$$, '42501', null, 'grup dışı kart açamaz');
select tests.as_user(tests.uid(2));
select throws_ok($$select public.save_my_card((select g from ctx), jsonb_set((select v from card), '{pace}', '100'))$$,
  '23514', null, 'özellik 99''u geçemez');
select lives_ok($$select public.save_my_card((select g from ctx), (select v from card))$$, 'üye kendi kartını açar');
select is((select (status, window_matches, finishing, position::text) from public.player_cards where user_id = tests.uid(2)),
  ('provisional'::text, 0, 90, 'fwd'::text), 'kart geçici başlar');
select throws_ok($$insert into public.player_cards (group_id, user_id, position, pace, stamina, shooting, finishing, passing, defending)
  values ((select g from ctx), tests.uid(2), 'gk', 1, 1, 1, 1, 1, 1)$$, '42501', null, 'tabloya doğrudan yazılamaz');
select tests.as_user(tests.uid(7));
select is((select count(*)::int from public.player_cards), 0, 'grup dışı kartları göremez');
select tests.as_user(tests.uid(3));
select is((select count(*)::int from public.player_cards), 1, 'grup üyesi kartları görür');

-- itiraz
select tests.as_user(tests.uid(2));
select throws_ok($$select public.object_card((select g from ctx), tests.uid(2), 'shooting', 'fazla', 70)$$, 'P0001', 'own_card', 'kendi kartına itiraz edemez');
select tests.as_user(tests.uid(7));
select throws_ok($$select public.object_card((select g from ctx), tests.uid(2), 'shooting', 'fazla', 70)$$, '42501', null, 'grup dışı itiraz edemez');
select tests.as_user(tests.uid(3));
select throws_ok($$select public.object_card((select g from ctx), tests.uid(2), 'shooting', '', 70)$$, 'P0001', 'note_required', 'not zorunlu');
select throws_ok($$select public.object_card((select g from ctx), tests.uid(2), 'speed', 'fazla', 70)$$, 'P0001', 'bad_attribute', 'bilinmeyen özellik');
select lives_ok($$select public.object_card((select g from ctx), tests.uid(2), 'shooting', 'Şut 85 fazla', 70)$$, 'üye itiraz eder');
select throws_ok($$select public.object_card((select g from ctx), tests.uid(2), 'shooting', 'yine', 60)$$, '23505', null, 'aynı özelliğe ikinci açık itiraz olmaz');
select tests.as_user(tests.uid(4));
select lives_ok($$select public.object_card((select g from ctx), tests.uid(2), 'shooting', 'bence de', null)$$, 'değersiz itiraz');
select tests.as_postgres();
select is((select shooting from public.player_cards where user_id = tests.uid(2)), 85, 'tek değerli itiraz puanı değiştirmez');

-- düzeltme itirazı kapatır, sayacı sıfırlar
update public.player_cards set window_matches = 2 where user_id = tests.uid(2);
select tests.as_user(tests.uid(2));
select public.save_my_card((select g from ctx), jsonb_set((select v from card), '{shooting}', '75'));
select tests.as_postgres();
select is((select count(*)::int from public.card_objections where status = 'resolved'), 2, 'düzeltilen özelliğin itirazları kapanır');
select is((select window_matches from public.player_cards where user_id = tests.uid(2)), 0, 'düzenleme sayacı sıfırlar');

-- 2 değerli itiraz ortalamayı uygular
select tests.as_user(tests.uid(3)); select public.object_card((select g from ctx), tests.uid(2), 'pace', 'Hız 80 değil', 60);
select tests.as_user(tests.uid(5)); select public.object_card((select g from ctx), tests.uid(2), 'pace', 'katılıyorum', 65);
select tests.as_postgres();
select is((select pace from public.player_cards where user_id = tests.uid(2)), 63, 'iki önerinin ortalaması (62,5 → 63) uygulanır');
select is((select count(*)::int from public.card_objections where attribute = 'pace' and status = 'applied'), 2, 'itirazlar uygulandı olarak kapanır');

-- skor kesinleşince sayaç, 3 maçta kilit
create or replace function pg_temp.play(n int) returns void language plpgsql as $$
declare m uuid;
begin
  for i in 1..n loop
    m := gen_random_uuid();
    insert into public.matches (id, group_id, created_by, venue_name, starts_at, ends_at, players_per_team, score_state)
      values (m, (select g from ctx), tests.uid(1), 'Saha', now() - interval '2 hours', now() - interval '1 hour', 4, 'pending');
    insert into public.match_participants (match_id, user_id, role, attendance, team)
      select m, tests.uid(j), 'player', 'going', (case when j <= 3 then 'A' else 'B' end)::public.team_side from generate_series(1, 6) j;
    update public.matches set score_state = 'confirmed' where id = m;
  end loop;
end $$;
select tests.as_user(tests.uid(3)); select public.object_card((select g from ctx), tests.uid(2), 'defending', 'Savunma 40 az bile', null);
select tests.as_postgres();
select pg_temp.play(3);
select is((select (window_matches, status) from public.player_cards where user_id = tests.uid(2)), (3, 'provisional'::text), 'açık itiraz varken kilitlenmez');
select tests.as_user(tests.uid(2));
select public.save_my_card((select g from ctx), jsonb_set((select v from card), '{defending}', '35'));
select tests.as_postgres();
select pg_temp.play(2);
select is((select status from public.player_cards where user_id = tests.uid(2)), 'provisional', '2 maç yetmez');
select pg_temp.play(1);
select is((select status from public.player_cards where user_id = tests.uid(2)), 'locked', '3 itirazsız maçta kilitlenir');
select tests.as_user(tests.uid(2));
select throws_ok($$select public.save_my_card((select g from ctx), (select v from card))$$, 'P0001', 'card_locked', 'kilitli kart düzenlenemez');
select tests.as_user(tests.uid(3));
select throws_ok($$select public.object_card((select g from ctx), tests.uid(2), 'pace', 'geç', 50)$$, 'P0001', 'card_locked', 'kilitli karta itiraz olmaz');

select * from finish();
rollback;
