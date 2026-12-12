begin;
\ir _helpers.psql
select plan(14);
select tests.make_users(11);
select tests.make_user('00000000-0000-0000-0000-0000000000ff', 'Dışarıdan');
create temp table ctx (g uuid, m uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(11);

-- U2 (üye) maç oluşturur: 4'er kişilik
select tests.as_user(tests.uid(2));
update ctx set m = (select id from public.create_match((select g from ctx), 'Yıldız Halısaha', null, null, now() + interval '1 day', now() + interval '1 day 1 hour', 4, '100 TL'));
select is((select attendance::text from public.match_participants where match_id = (select m from ctx) and user_id = tests.uid(2)), 'going', 'oluşturan otomatik gelir');
select is((select scorekeeper_id from public.matches where id = (select m from ctx)), tests.uid(2), 'skoru oluşturan tutar');
select tests.as_postgres();
select is((select count(*)::int from public.notifications where kind = 'match_created'), 10, 'diğer 10 üyeye bildirim');

-- U3..U8 gelir (7 kişi), misafir eklenir (8 = dolu)
select tests.as_user(tests.uid(i)), public.set_attendance((select m from ctx), 'going') from generate_series(3, 8) i;
select tests.as_user(tests.uid(2));
select lives_ok($$select public.add_guest((select m from ctx), 'Kuzen Ahmet')$$, 'oluşturan misafir ekler');
select tests.as_user(tests.uid(9));
select is((select attendance::text from public.set_attendance((select m from ctx), 'going')), 'waitlist', '9. kişi yedeğe düşer (misafir kapasiteye sayılır)');
select tests.as_user(tests.uid(10));
select is((select attendance::text from public.set_attendance((select m from ctx), 'going')), 'waitlist', '10. kişi de yedek');
select tests.as_user(tests.uid(11));
select is((select role::text from public.set_attendance((select m from ctx), 'spectator')), 'spectator', 'seyirci kapasiteye sayılmaz');

-- takımlar kuruluyken U3 çekilir → U9 terfi, takımsız; oluşturana takım güncelle bildirimi
select tests.as_postgres();
update public.match_participants set team = 'A', slot = 'gk' where match_id = (select m from ctx) and user_id = tests.uid(3);
select tests.as_user(tests.uid(3));
select public.set_attendance((select m from ctx), 'not_going');
select tests.as_postgres();
select is((select team from public.match_participants where match_id = (select m from ctx) and user_id = tests.uid(3)), null, 'çekilenin takımı temizlenir');
select is((select attendance::text from public.match_participants where match_id = (select m from ctx) and user_id = tests.uid(9)), 'going', 'en eski yedek kadroya girer');
select is((select count(*)::int from public.notifications where kind = 'promoted' and user_id = tests.uid(9)), 1, 'terfi edene bildirim');
select is((select count(*)::int from public.notifications where kind = 'teams_need_update' and user_id = tests.uid(2)), 1, 'oluşturana takımları güncelle bildirimi');

select tests.as_user('00000000-0000-0000-0000-0000000000ff');
select throws_ok($$select public.set_attendance((select m from ctx), 'going')$$, '42501', null, 'üye olmayan katılamaz');
select tests.as_user(tests.uid(4));
select throws_ok($$select public.add_guest((select m from ctx), 'X')$$, '42501', null, 'sıradan üye misafir ekleyemez');
select throws_ok($$select public.create_match((select g from ctx), 'S', null, null, now() + interval '2 hours', now() + interval '1 hour', 7, null)$$, '23514', null, 'bitiş başlangıçtan önce olamaz');
select * from finish();
rollback;
