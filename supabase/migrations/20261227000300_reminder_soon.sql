-- Maçtan 2 saat önce ikinci hatırlatma ("2 saat kaldı"). Geç açılan maçlara "yarın maç var" gitmez.
alter table public.matches add column reminder_soon_sent_at timestamptz;

create or replace function public._queue_reminders() returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0; k int := 0;
begin
  with due as (
    update matches set reminder_sent_at = now()
    where status = 'planned' and reminder_sent_at is null
      and starts_at > now() + interval '2 hours' and starts_at <= now() + interval '24 hours'
    returning id, starts_at, venue_name
  ), ins as (
    insert into notifications (user_id, kind, payload)
    select p.user_id, 'reminder', jsonb_build_object('match_id', d.id, 'starts_at', d.starts_at, 'venue', d.venue_name)
    from due d join match_participants p on p.match_id = d.id
    where p.user_id is not null and p.attendance = 'going' and p.role <> 'spectator'
    returning 1
  )
  select count(*) into n from ins;

  with due as (
    update matches set reminder_soon_sent_at = now()
    where status = 'planned' and reminder_soon_sent_at is null
      and starts_at > now() and starts_at <= now() + interval '2 hours'
    returning id, starts_at, venue_name
  ), ins as (
    insert into notifications (user_id, kind, payload)
    select p.user_id, 'reminder_soon', jsonb_build_object('match_id', d.id, 'starts_at', d.starts_at, 'venue', d.venue_name)
    from due d join match_participants p on p.match_id = d.id
    where p.user_id is not null and p.attendance = 'going' and p.role <> 'spectator'
    returning 1
  )
  select count(*) into k from ins;
  return n + k;
end $$;
revoke execute on function public._queue_reminders() from public, anon, authenticated;

-- 2 saat hatırlatması en fazla 5 dakika gecikmeli gitsin.
select cron.alter_job((select jobid from cron.job where jobname = 'push-reminders'), schedule := '*/5 * * * *');
