-- Bildirimler: push token kaydı, maç hatırlatması, dispatch-push yardımcıları.
alter table public.matches add column reminder_sent_at timestamptz;

create or replace function public.register_push_token(p_token text, p_platform text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_platform not in ('ios', 'android') then
    raise exception 'invalid_platform' using errcode = '22023';
  end if;
  -- aynı cihaz başka hesapla açıldıysa eski hesaba bildirim gitmesin
  delete from push_tokens where token = p_token and user_id <> auth.uid();
  insert into push_tokens (user_id, token, platform) values (auth.uid(), p_token, p_platform)
    on conflict (user_id, token) do update set platform = excluded.platform;
end $$;
revoke execute on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;

-- Maçına 24 saatten az kalan, henüz hatırlatılmamış planlı maçlar için gelen hesaplara bir kez yazar.
create or replace function public._queue_reminders() returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0;
begin
  with due as (
    update matches set reminder_sent_at = now()
    where status = 'planned' and reminder_sent_at is null
      and starts_at > now() and starts_at <= now() + interval '24 hours'
    returning id, starts_at, venue_name
  ), ins as (
    insert into notifications (user_id, kind, payload)
    select p.user_id, 'reminder', jsonb_build_object('match_id', d.id, 'starts_at', d.starts_at, 'venue', d.venue_name)
    from due d join match_participants p on p.match_id = d.id
    where p.user_id is not null and p.attendance = 'going' and p.role <> 'spectator'
    returning 1
  )
  select count(*) into n from ins;
  return n;
end $$;

create or replace function public._pending_notifications(p_limit int) returns setof jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', n.id, 'user_id', n.user_id, 'kind', n.kind, 'payload', n.payload,
    'tokens', coalesce((select jsonb_agg(t.token) from push_tokens t where t.user_id = n.user_id), '[]'::jsonb))
  from notifications n where n.sent_at is null order by n.id limit p_limit;
$$;

create or replace function public._mark_notifications_sent(p_ids bigint[]) returns void
language sql security definer set search_path = public as $$
  update notifications set sent_at = now() where id = any(p_ids) and sent_at is null;
$$;

create or replace function public._delete_push_tokens(p_tokens text[]) returns void
language sql security definer set search_path = public as $$
  delete from push_tokens where token = any(p_tokens);
$$;

revoke execute on function public._queue_reminders() from public, anon, authenticated;
revoke execute on function public._pending_notifications(int) from public, anon, authenticated;
revoke execute on function public._mark_notifications_sent(bigint[]) from public, anon, authenticated;
revoke execute on function public._delete_push_tokens(text[]) from public, anon, authenticated;
grant execute on function public._pending_notifications(int), public._mark_notifications_sent(bigint[]),
  public._delete_push_tokens(text[]) to service_role;

select cron.schedule('push-reminders', '*/15 * * * *', $$select public._queue_reminders()$$);
select cron.schedule('dispatch-push', '* * * * *', $$select public._call_function('dispatch-push')$$);
