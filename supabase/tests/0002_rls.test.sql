begin;
\ir _helpers.psql
select plan(9);
select tests.make_user('00000000-0000-0000-0000-00000000000a', 'Ali');
select tests.make_user('00000000-0000-0000-0000-00000000000b', 'Berk');

select tests.as_user('00000000-0000-0000-0000-00000000000a');
create temp table g as select * from public.create_group('Cuma Maçı');
grant select on g to authenticated;
select is((select role::text from public.group_members where user_id = '00000000-0000-0000-0000-00000000000a'), 'admin', 'kuran admin olur');
select matches((select invite_code from g), '^[A-Z0-9]{8}$', 'davet kodu 8 karakter');

select tests.as_user('00000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.groups), 0, 'üye olmayan grubu göremez');
select is((select count(*)::int from public.profiles), 1, 'ortak grubu olmayanın profilini göremez');
select throws_ok($$select public.join_group_by_code('YANLIS00')$$, 'P0001', 'invalid_invite', 'yanlış kod');
select is((select name from public.join_group_by_code((select invite_code from g))), 'Cuma Maçı', 'kodla katılır');
select is((select count(*)::int from public.groups), 1, 'üye olunca görür');
select throws_ok($$select count(*) from public.ratings$$, '42501', null, 'puanlar okunamaz');
select throws_ok($$insert into public.ratings (match_id, rater_participant_id, ratee_participant_id, score) values (gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 5)$$, '42501', null, 'puan doğrudan yazılamaz');
select * from finish();
rollback;
