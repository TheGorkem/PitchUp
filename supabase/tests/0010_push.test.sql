begin;
\ir _helpers.psql
select plan(9);
select tests.make_users(4);
create temp table ctx (g uuid, m uuid, far uuid);
grant all on ctx to authenticated;
insert into ctx (g) select tests.make_group(4);
update ctx set m = tests.make_match(g, 3);
-- 3 gün sonraki maça henüz hatırlatma gitmez
update ctx set far = gen_random_uuid();
insert into public.matches (id, group_id, created_by, venue_name, starts_at, ends_at, players_per_team)
  select far, g, tests.uid(1), 'Uzak', now() + interval '3 days', now() + interval '3 days 1 hour', 4 from ctx;
insert into public.match_participants (match_id, user_id, role, attendance) select far, tests.uid(1), 'player', 'going' from ctx;
-- gelmeyen ve seyirci hatırlatma almaz
insert into public.match_participants (match_id, user_id, role, attendance) select m, tests.uid(4), 'player', 'not_going' from ctx;
update public.matches set starts_at = now() + interval '23 hours 50 minutes' where id = (select m from ctx);

select public._queue_reminders();
select public._queue_reminders();
select is((select count(*)::int from public.notifications where kind = 'reminder' and payload->>'match_id' = (select m::text from ctx)), 3,
  'iki cron turunda gelen 3 kişiye tek hatırlatma');
select is((select count(*)::int from public.notifications where kind = 'reminder' and user_id = tests.uid(4)), 0, 'gelmeyen hatırlatma almaz');
select is((select count(*)::int from public.notifications where kind = 'reminder' and payload->>'match_id' = (select far::text from ctx)), 0,
  '24 saatten uzak maça hatırlatma yok');
select isnt((select reminder_sent_at from public.matches where id = (select m from ctx)), null, 'reminder_sent_at yazılır');

-- token kaydı
select tests.as_user(tests.uid(2));
select public.register_push_token('ExponentPushToken[abc]', 'ios');
select public.register_push_token('ExponentPushToken[abc]', 'ios');
select is((select count(*)::int from public.push_tokens where user_id = tests.uid(2)), 1, 'aynı token iki kez kaydedilmez');
select throws_ok($$select public.register_push_token('x', 'windows')$$, '22023', 'invalid_platform', 'bilinmeyen platform reddedilir');
-- cihaz başka hesaba geçerse token yeni hesaba taşınır
select tests.as_user(tests.uid(3));
select public.register_push_token('ExponentPushToken[abc]', 'ios');
select tests.as_postgres();
select is((select array_agg(user_id::text) from public.push_tokens where token = 'ExponentPushToken[abc]'), array[tests.uid(3)::text], 'token yeni hesaba taşınır');

-- gönderim yardımcıları
select is((select count(*)::int from public._pending_notifications(100) p where (p->>'user_id')::uuid = tests.uid(3)
  and p->'tokens' ? 'ExponentPushToken[abc]'), 1, 'bekleyen bildirim token listesiyle gelir');
select public._mark_notifications_sent(array(select id from public.notifications where user_id = tests.uid(3)));
select is((select count(*)::int from public._pending_notifications(100) p where (p->>'user_id')::uuid = tests.uid(3)), 0, 'gönderilen bir daha gelmez');
select * from finish();
rollback;
