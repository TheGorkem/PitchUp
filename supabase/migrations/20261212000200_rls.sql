-- Yardımcılar
create or replace function public.is_group_member(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = g and user_id = auth.uid());
$$;

create or replace function public.is_group_admin(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = g and user_id = auth.uid() and role = 'admin');
$$;

create or replace function public.can_manage_match(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from matches x
    where x.id = m and (x.created_by = auth.uid() or public.is_group_admin(x.group_id))
  );
$$;

create or replace function public.shares_group_with(u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from group_members a join group_members b on a.group_id = b.group_id
    where a.user_id = auth.uid() and b.user_id = u
  );
$$;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.matches enable row level security;
alter table public.match_participants enable row level security;
alter table public.goal_events enable row level security;
alter table public.event_disputes enable row level security;
alter table public.ratings enable row level security;
alter table public.match_player_scores enable row level security;
alter table public.player_group_stats enable row level security;
alter table public.push_tokens enable row level security;
alter table public.notifications enable row level security;

-- Doğrudan yazma yalnız profillerde ve push token'larda; diğer tüm yazmalar RPC ile.
revoke insert, update, delete on all tables in schema public from anon, authenticated;
revoke all on public.ratings from anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant insert, delete on public.push_tokens to authenticated;

create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_group_with(id));
create policy profiles_insert on public.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy groups_read on public.groups for select to authenticated using (public.is_group_member(id));
create policy members_read on public.group_members for select to authenticated using (public.is_group_member(group_id));
create policy matches_read on public.matches for select to authenticated using (public.is_group_member(group_id));
create policy participants_read on public.match_participants for select to authenticated
  using (exists (select 1 from public.matches m where m.id = match_id and public.is_group_member(m.group_id)));
create policy goals_read on public.goal_events for select to authenticated
  using (exists (select 1 from public.matches m where m.id = match_id and public.is_group_member(m.group_id)));
create policy disputes_read on public.event_disputes for select to authenticated
  using (exists (select 1 from public.goal_events e join public.matches m on m.id = e.match_id
                 where e.id = goal_event_id and public.is_group_member(m.group_id)));
create policy scores_read on public.match_player_scores for select to authenticated
  using (exists (select 1 from public.matches m where m.id = match_id and m.status = 'finalized' and public.is_group_member(m.group_id)));
create policy stats_read on public.player_group_stats for select to authenticated using (public.is_group_member(group_id));
create policy tokens_own on public.push_tokens for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_own on public.notifications for select to authenticated using (user_id = auth.uid());
