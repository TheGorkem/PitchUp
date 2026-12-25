-- Yerel deneme verisi (sadece `supabase db reset` / `supabase start` ile yerel veritabanına yüklenir,
-- bulut projesine gönderilmez). 14 test hesabı, şifre: test1234 (app/src/components/DevLogin.tsx).
--   test1@halisaha.test  = Organizatör (grup yöneticisi)
--   Grup "Perşembe Maçı", davet kodu TEST2026
--   Maç 1: gelecek hafta, 14 kişi geliyor, takımlar ayrılmadı  -> takım kurmayı dene
--   Maç 2: 2 saat önce başladı, takımlar ayrıldı                -> skor gir / onayla / puanla akışını dene

do $$
declare
  names text[] := array['Organizatör','Emre','Burak','Can','Mert','Kerem','Onur','Serkan','Hakan','Volkan','Tolga','Barış','Cem','Arda'];
  pos public.position[] := array['mid','gk','def','def','mid','fwd','fwd','gk','def','def','mid','mid','fwd','fwd']::public.position[];
  uid uuid;
  g uuid := 'd1000000-0000-0000-0000-000000000001';
  m1 uuid := 'd2000000-0000-0000-0000-000000000001';
  m2 uuid := 'd2000000-0000-0000-0000-000000000002';
  pm uuid;
  d int;
begin
  for i in 1..14 loop
    uid := ('d0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid;
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                            confirmation_token, email_change, email_change_token_new, recovery_token)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated',
            'test' || i || '@halisaha.test', extensions.crypt('test1234', extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, uid::text,
            json_build_object('sub', uid::text, 'email', 'test' || i || '@halisaha.test', 'email_verified', true),
            'email', now(), now(), now());
    insert into public.profiles (id, display_name, preferred_position) values (uid, names[i], pos[i]);
  end loop;

  insert into public.groups (id, name, invite_code, created_by)
    values (g, 'Perşembe Maçı', 'TEST2026', 'd0000000-0000-0000-0000-000000000001');
  insert into public.group_members (group_id, user_id, role)
    select g, ('d0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid,
           case when i = 1 then 'admin'::public.group_role else 'member' end
    from generate_series(1, 14) i;

  -- Maç 1: gelecek hafta, takımlar ayrılmadı
  insert into public.matches (id, group_id, created_by, venue_name, venue_address, starts_at, ends_at,
                              players_per_team, fee_note, scorekeeper_id)
    values (m1, g, 'd0000000-0000-0000-0000-000000000001', 'Yıldız Halısaha', 'Kadıköy, İstanbul',
            date_trunc('hour', now()) + interval '7 days', date_trunc('hour', now()) + interval '7 days 1 hour',
            7, 'Kişi başı 150 TL', 'd0000000-0000-0000-0000-000000000001');
  insert into public.match_participants (match_id, user_id, role, attendance)
    select m1, ('d0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, 'player', 'going'
    from generate_series(1, 14) i;

  -- Maç 2: 2 saat önce oynandı, takımlar hazır (1-7 A, 8-14 B), skor girilmedi
  insert into public.matches (id, group_id, created_by, venue_name, venue_address, starts_at, ends_at,
                              players_per_team, fee_note, scorekeeper_id, teams_locked)
    values (m2, g, 'd0000000-0000-0000-0000-000000000001', 'Yıldız Halısaha', 'Kadıköy, İstanbul',
            date_trunc('hour', now()) - interval '2 hours', date_trunc('hour', now()) - interval '1 hour',
            7, 'Kişi başı 150 TL', 'd0000000-0000-0000-0000-000000000001', true);
  insert into public.match_participants (match_id, user_id, role, attendance, team)
    select m2, ('d0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, 'player', 'going',
           case when i <= 7 then 'A'::public.team_side else 'B'::public.team_side end
    from generate_series(1, 14) i;
  -- Oyuncu kartları: 1-13 kartlı (1-9 kilitli, 10-13 geçici), 14 (Arda) kartsız.
  insert into public.player_cards (group_id, user_id, position, pace, stamina, shooting, finishing, passing, defending, status, window_matches)
    select g, ('d0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid,
           pos[i],
           55 + (i * 7) % 35, 50 + (i * 11) % 40, 45 + (i * 13) % 45, 45 + (i * 17) % 50, 50 + (i * 5) % 40, 40 + (i * 19) % 50,
           case when i <= 9 then 'locked' else 'provisional' end, case when i <= 9 then 3 else i - 10 end
    from generate_series(1, 13) i;

  -- Geçmiş 8 maç (skoru kesinleşmiş): Kerem (6) eskiden maç başı 2 gol, son 30 günde 1 gol atıyor.
  -- Kartında Bitiricilik/Şut/Kondisyon düşüşü görünsün diye.
  for d in select unnest(array[100, 90, 80, 70, 60, 50, 20, 10]) loop
    pm := gen_random_uuid();
    insert into public.matches (id, group_id, created_by, venue_name, starts_at, ends_at, players_per_team,
                                status, teams_locked, score_state, score_version, score_a, score_b, score_confirmed_at)
      values (pm, g, 'd0000000-0000-0000-0000-000000000001', 'Yıldız Halısaha',
              date_trunc('hour', now()) - make_interval(days => d), date_trunc('hour', now()) - make_interval(days => d) + interval '1 hour',
              7, 'finalized', true, 'confirmed', 1, case when d > 30 then 2 else 1 end, 1, now() - make_interval(days => d));
    insert into public.match_participants (match_id, user_id, role, attendance, team)
      select pm, ('d0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, 'player', 'going',
             case when i <= 7 then 'A'::public.team_side else 'B'::public.team_side end
      from generate_series(1, 14) i;
    insert into public.match_stat_lines (match_id, participant_id, goals, assists, key_passes)
      select pm, p.id, case when p.user_id = 'd0000000-0000-0000-0000-000000000006' then (case when d > 30 then 2 else 1 end) else 1 end, 0, 0
      from public.match_participants p
      where p.match_id = pm and p.user_id in ('d0000000-0000-0000-0000-000000000006', 'd0000000-0000-0000-0000-000000000013');
  end loop;
  -- Oyuncu istatistikleri (Profil'deki kart ve "Kartım" düğmesi bunlarla görünür).
  for i in 1..14 loop
    perform public._recompute_player_stats(g, ('d0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid);
  end loop;

  -- Son geçmiş maçta tahminler, forma golü, maçın oyuncusu ve geyik oyları (özette "Maçın ödülleri").
  select id into pm from public.matches where group_id = g and status = 'finalized' order by starts_at desc limit 1;
  update public.matches set forma_goal_participant_id = (select id from public.match_participants where match_id = pm and user_id = 'd0000000-0000-0000-0000-000000000013') where id = pm;
  insert into public.goal_predictions (match_id, voter_id, target_participant_id, goals)
    select pm, v.uid, p.id, v.goals from (values
      ('d0000000-0000-0000-0000-000000000001'::uuid, 'd0000000-0000-0000-0000-000000000006'::uuid, 1),
      ('d0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000006', 2),
      ('d0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000013', 1),
      ('d0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000006', 3)) v(uid, target, goals)
    join public.match_participants p on p.match_id = pm and p.user_id = v.target;
  insert into public.forma_predictions (match_id, voter_id, target_participant_id)
    select pm, v.uid, p.id from (values
      ('d0000000-0000-0000-0000-000000000001'::uuid, 'd0000000-0000-0000-0000-000000000013'::uuid),
      ('d0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000006')) v(uid, target)
    join public.match_participants p on p.match_id = pm and p.user_id = v.target;
  insert into public.match_player_scores (match_id, participant_id, score, rater_count, counts_for_rating, is_mvp)
    select pm, id, 8.4, 6, true, true from public.match_participants where match_id = pm and user_id = 'd0000000-0000-0000-0000-000000000006';
  insert into public.mvp_votes (match_id, voter_participant_id, nominee_participant_id)
    select pm, v.id, n.id from public.match_participants v, public.match_participants n
    where v.match_id = pm and n.match_id = pm and n.user_id = 'd0000000-0000-0000-0000-000000000006'
      and v.user_id in ('d0000000-0000-0000-0000-000000000001', 'd0000000-0000-0000-0000-000000000002', 'd0000000-0000-0000-0000-000000000003', 'd0000000-0000-0000-0000-000000000007');
  insert into public.fun_votes (match_id, voter_participant_id, category, nominee_participant_id)
    select pm, v.id, x.cat, n.id from (values
      ('balon', 'd0000000-0000-0000-0000-000000000005'::uuid, array[2, 3, 4, 6, 7]),
      ('surpriz', 'd0000000-0000-0000-0000-000000000014', array[8, 9, 10, 11]),
      ('ayaksiz', 'd0000000-0000-0000-0000-000000000010', array[1, 2, 3])) x(cat, nominee, voters)
    join public.match_participants n on n.match_id = pm and n.user_id = x.nominee
    join public.match_participants v on v.match_id = pm
      and v.user_id in (select ('d0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid from unnest(x.voters) i);
  -- Aynı maçta rozetler, günün rezili (Volkan) ve kurtarıcısı (Direk).
  insert into public.fun_votes (match_id, voter_participant_id, category, nominee_participant_id)
    select pm, v.id, x.cat, n.id from (values
      ('rezil', 10, array[1, 2, 3, 6]), ('oksijen', 10, array[1, 4]), ('direk', 6, array[1, 2, 5]), ('cigersiz', 11, array[3, 8, 9]),
      ('gizli_forvet', 14, array[2, 13]), ('wifi', 4, array[5, 7, 12]), ('taksici', 1, array[2, 3]), ('kurtarici', null, array[1, 6, 13])) x(cat, nominee, voters)
    left join public.match_participants n on n.match_id = pm and n.user_id = ('d0000000-0000-0000-0000-' || lpad(x.nominee::text, 12, '0'))::uuid
    join public.match_participants v on v.match_id = pm
      and v.user_id in (select ('d0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid from unnest(x.voters) i);
  -- Volkan (10) son maçta çöktü, Tolga (11) parladı: kartlarda çatlak ve yukarı ok.
  insert into public.match_player_scores (match_id, participant_id, score, rater_count, counts_for_rating)
    select m.id, p.id, case when m.id <> pm then 7.2 when p.user_id = 'd0000000-0000-0000-0000-000000000010' then 4.6 else 9.1 end, 6, true
    from public.matches m join public.match_participants p on p.match_id = m.id
    where m.group_id = g and m.status = 'finalized'
      and p.user_id in ('d0000000-0000-0000-0000-000000000010', 'd0000000-0000-0000-0000-000000000011');
  insert into public.match_excuses (participant_id, match_id, body)
    select p.id, pm, x.body from (values ('d0000000-0000-0000-0000-000000000010'::uuid, 'Rüzgâr ters esti'), ('d0000000-0000-0000-0000-000000000004', 'Belim tutuldu')) x(uid, body)
    join public.match_participants p on p.match_id = pm and p.user_id = x.uid;
  -- Mahkeme: karara bağlanmış bir dava (Volkan suçlu) ve sanığı Organizatör olan, savunma bekleyen bir dava.
  insert into public.court_cases (match_id, accuser_participant_id, accused_participant_id, charge, closes_at, defense_started_at, defense)
    select pm, a.id, d.id, 'Şu pas verilmez miydi?', now() - interval '1 day', now() - interval '2 days', 'Ayakkabı yeniydi, zemin kaydı'
    from public.match_participants a, public.match_participants d
    where a.match_id = pm and d.match_id = pm and a.user_id = 'd0000000-0000-0000-0000-000000000006' and d.user_id = 'd0000000-0000-0000-0000-000000000010';
  insert into public.court_votes (case_id, voter_id, verdict)
    select c.id, ('d0000000-0000-0000-0000-' || lpad(i::text, 12, '0'))::uuid, case when i <= 4 then 'suclu' else 'acidim' end
    from public.court_cases c, generate_series(1, 5) i;
  insert into public.court_cases (match_id, accuser_participant_id, accused_participant_id, charge)
    select pm, a.id, d.id, 'Bu golde kaleci uyudu' from public.match_participants a, public.match_participants d
    where a.match_id = pm and d.match_id = pm and a.user_id = 'd0000000-0000-0000-0000-000000000003' and d.user_id = 'd0000000-0000-0000-0000-000000000001';

  -- Maç 1 (gelecek hafta): birkaç kişi tahmin yaptı; maç başlayana kadar sadece kendi tahminini görür.
  insert into public.goal_predictions (match_id, voter_id, target_participant_id, goals)
    select m1, ('d0000000-0000-0000-0000-' || lpad(v::text, 12, '0'))::uuid, p.id, 1 + (v % 2)
    from generate_series(2, 5) v join public.match_participants p on p.match_id = m1 and p.user_id = 'd0000000-0000-0000-0000-000000000006';

  -- Maç 2'de oyuncular sahada yerlerinde (2-3-1): önce kaleci, sonra sırayla.
  update public.matches set formation_a = '2-3-1', formation_b = '2-3-1' where id = m2;
  update public.match_participants p set slot = (array['gk','l0-0','l0-1','l1-0','l1-1','l1-2','l2-0'])[x.rn]
    from (select mp.id, row_number() over (partition by mp.team order by (pr.preferred_position = 'gk') desc, mp.user_id) rn
          from public.match_participants mp join public.profiles pr on pr.id = mp.user_id where mp.match_id = m2) x
    where p.id = x.id;
end $$;
