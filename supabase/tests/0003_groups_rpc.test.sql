begin;
\ir _helpers.psql
select plan(4);
select tests.make_user('00000000-0000-0000-0000-00000000000a', 'Ali');
select tests.make_user('00000000-0000-0000-0000-00000000000b', 'Berk');
select tests.as_user('00000000-0000-0000-0000-00000000000a');
create temp table g as select * from public.create_group('Grup');
grant select on g to authenticated;
select tests.as_user('00000000-0000-0000-0000-00000000000b');
select lives_ok($$select public.join_group_by_code((select invite_code from g))$$, 'katılır');
select lives_ok($$select public.join_group_by_code((select invite_code from g))$$, 'tekrar katılmak hata vermez');
select throws_ok($$select public.set_member_role((select id from g), '00000000-0000-0000-0000-00000000000b', 'admin')$$, '42501', null, 'üye rol veremez');
select tests.as_user('00000000-0000-0000-0000-00000000000a');
select public.set_member_role((select id from g), '00000000-0000-0000-0000-00000000000b', 'admin');
select is((select role::text from public.group_members where user_id = '00000000-0000-0000-0000-00000000000b'), 'admin', 'admin rol verir');
select * from finish();
rollback;
