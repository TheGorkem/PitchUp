begin;
\ir _helpers.psql
select plan(14);
select tests.make_users(5);
create temp table ctx (g1 uuid, g2 uuid);
grant all on ctx to authenticated;
-- g1: U1, U2 · g2: U1, U3 · U4 ve U5 hiçbir ortak grupta değil
insert into ctx select tests.make_group(2), gen_random_uuid();
insert into public.groups (id, name, invite_code, created_by) select g2, 'İkinci', 'ARCADE22', tests.uid(3) from ctx;
insert into public.group_members (group_id, user_id) select g2, tests.uid(i) from ctx, unnest(array[1, 3]) i;

select tests.as_user(tests.uid(1));
select lives_ok($$ select public.submit_arcade_score('penalty', 50, now()) $$, 'skor gönderilir');
select lives_ok($$ select public.submit_arcade_score('penalty', 30, now()) $$, 'düşük skor hata vermez');
select lives_ok($$ select public.submit_arcade_score('penalty', 90, now() - interval '21 days') $$, 'eski haftanın skoru sonradan gönderilebilir');
select throws_ok($$ select public.submit_arcade_score('tavla', 5, now()) $$, '23514', null, 'bilinmeyen oyun reddedilir');
select throws_ok($$ select public.submit_arcade_score('penalty', 0, now()) $$, '23514', null, 'sıfır skor kaydedilmez');
select throws_ok($$ select * from public.arcade_scores $$, '42501', null, 'tablo doğrudan okunamaz');
select tests.as_user(tests.uid(2));
select public.submit_arcade_score('penalty', 70, now() + interval '30 days');
select tests.as_user(tests.uid(3));
select public.submit_arcade_score('penalty', 60, now());
select tests.as_user(tests.uid(4));
select public.submit_arcade_score('penalty', 999, now());

select tests.as_user(tests.uid(1));
select results_eq($$ select name, best from public.arcade_leaderboard('penalty') $$,
  $$ values ('U2', 70), ('U3', 60), ('U1', 50) $$, 'bu hafta: ortak gruptaki herkes, en iyi skorla; ileri saat bugüne çekilir');
select results_eq($$ select name, best from public.arcade_leaderboard('penalty', null, false) $$,
  $$ values ('U1', 90), ('U2', 70), ('U3', 60) $$, 'tüm zamanlar: haftaların en iyisi');
select results_eq($$ select name, best from public.arcade_leaderboard('penalty', (select g1 from ctx)) $$,
  $$ values ('U2', 70), ('U1', 50) $$, 'tek grup');
select tests.as_postgres();
update public.profiles set nickname = 'Golcü', avatar_url = 'https://x/y.jpg' where id in (tests.uid(2), tests.uid(3));
insert into public.blocks (blocker_id, blocked_id) values (tests.uid(1), tests.uid(2));
select tests.as_user(tests.uid(1));
select results_eq($$ select name, avatar_url from public.arcade_leaderboard('penalty') where best <> 50 $$,
  $$ values ('U2', null), ('Golcü', 'https://x/y.jpg') $$, 'lakap ve fotoğraf gelir, engellenende gizlenir');
select is((select count(*)::int from public.arcade_leaderboard('juggle')), 0, 'oyunlar ayrı sıralanır');
select tests.as_user(tests.uid(5));
select throws_ok($$ select * from public.arcade_leaderboard('penalty', (select g1 from ctx)) $$, '42501', null, 'grup dışı göremez');
select is((select count(*)::int from public.arcade_leaderboard('penalty')), 0, 'grubu olmayan başkalarını görmez');
select tests.as_postgres();
delete from auth.users where id = tests.uid(2);
select is((select count(*)::int from public.arcade_scores where user_id = tests.uid(2)), 0, 'hesap silinince skorları silinir');
select * from finish();
rollback;
