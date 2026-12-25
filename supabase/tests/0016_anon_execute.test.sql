begin;
select plan(3);

select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege('anon', p.oid, 'execute')
     and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')),
  0, 'giriş yapmamış rol hiçbir public fonksiyonu çağıramaz');

select ok(has_function_privilege('authenticated', 'public.create_group(text)', 'execute'), 'giriş yapmış kullanıcı grup kurabilir');
select ok(not has_function_privilege('authenticated', 'public._pending_notifications(integer)', 'execute'), 'iç fonksiyonlar kapalı kalır');

select * from finish();
rollback;
