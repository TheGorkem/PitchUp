begin;
\ir _helpers.psql
select plan(5);
select tests.make_users(3);
create temp table ctx (g uuid, m uuid, late uuid);
insert into ctx (g) select tests.make_group(3);
update ctx set m = tests.make_match(g, 3);
update public.matches set starts_at = now() + interval '1 hour 50 minutes', ends_at = now() + interval '2 hours 50 minutes',
  reminder_sent_at = now() - interval '20 hours' where id = (select m from ctx);

select public._queue_reminders();
select public._queue_reminders();
select is((select count(*)::int from public.notifications where kind = 'reminder_soon' and payload->>'match_id' = (select m::text from ctx)), 3,
  'maça 2 saatten az kala gelen 3 kişiye tek "2 saat kaldı" hatırlatması');
select isnt((select reminder_soon_sent_at from public.matches where id = (select m from ctx)), null, 'reminder_soon_sent_at yazılır');

-- 1,5 saat sonraya yeni açılan maça "yarın maç var" gitmez, yalnızca "2 saat kaldı" gider
update ctx set late = gen_random_uuid();
insert into public.matches (id, group_id, created_by, venue_name, starts_at, ends_at, players_per_team)
  select late, g, tests.uid(1), 'Geç', now() + interval '90 minutes', now() + interval '150 minutes', 4 from ctx;
insert into public.match_participants (match_id, user_id, role, attendance)
  select late, tests.uid(i), 'player', 'going' from ctx, generate_series(1, 3) i;
select public._queue_reminders();
select is((select count(*)::int from public.notifications where kind = 'reminder' and payload->>'match_id' = (select late::text from ctx)), 0,
  'geç açılan maça "yarın" hatırlatması yok');
select is((select count(*)::int from public.notifications where kind = 'reminder_soon' and payload->>'match_id' = (select late::text from ctx)), 3,
  'geç açılan maça "2 saat kaldı" hatırlatması');

-- 3 saat sonraki maça henüz 2 saat hatırlatması yok
update public.matches set starts_at = now() + interval '3 hours', ends_at = now() + interval '4 hours', reminder_soon_sent_at = null where id = (select m from ctx);
delete from public.notifications where kind = 'reminder_soon';
select public._queue_reminders();
select is((select count(*)::int from public.notifications where kind = 'reminder_soon' and payload->>'match_id' = (select m::text from ctx)), 0,
  '2 saatten uzak maça "2 saat kaldı" yok');

select * from finish();
rollback;
