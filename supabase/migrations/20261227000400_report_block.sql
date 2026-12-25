-- Şikayet ve engelleme (mağaza kuralları: kullanıcı içeriği olan uygulamada zorunlu).
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  group_id uuid references public.groups(id) on delete set null,
  reason text not null check (reason in ('abuse', 'fake', 'inappropriate_photo', 'cheating', 'other')),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  check (reporter_id <> target_id)
);
create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
revoke all on public.reports, public.blocks from anon, authenticated;

create or replace function public.report_user(p_user uuid, p_group uuid, p_reason text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'self_report'; end if;
  if p_reason not in ('abuse', 'fake', 'inappropriate_photo', 'cheating', 'other') then raise exception 'bad_reason'; end if;
  if not is_group_member(p_group) or not exists (select 1 from group_members where group_id = p_group and user_id = p_user) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into reports (reporter_id, target_id, group_id, reason, note) values (auth.uid(), p_user, p_group, p_reason, nullif(trim(p_note), ''));
  -- Yöneticiler kimin şikayet ettiğini görmez; yalnızca bir şikayet olduğunu.
  perform _notify(m.user_id, 'report', jsonb_build_object('group_id', p_group))
    from group_members m where m.group_id = p_group and m.role = 'admin' and m.user_id not in (auth.uid(), p_user);
end $$;

create or replace function public.block_user(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'self_block'; end if;
  insert into blocks (blocker_id, blocked_id) values (auth.uid(), p_user) on conflict do nothing;
end $$;

create or replace function public.unblock_user(p_user uuid) returns void
language sql security definer set search_path = public as $$
  delete from blocks where blocker_id = auth.uid() and blocked_id = p_user;
$$;

create or replace function public.my_blocks() returns uuid[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(blocked_id order by created_at), '{}') from blocks where blocker_id = auth.uid();
$$;

revoke execute on function public.report_user(uuid, uuid, text, text), public.block_user(uuid), public.unblock_user(uuid), public.my_blocks() from public, anon;
grant execute on function public.report_user(uuid, uuid, text, text), public.block_user(uuid), public.unblock_user(uuid), public.my_blocks() to authenticated;
