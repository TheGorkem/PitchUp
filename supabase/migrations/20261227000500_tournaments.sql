-- Grup içi turnuva: lig (herkes herkesle) veya eleme. Fikstürü uygulama üretir, sunucu doğrular ve kaydeder.
create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  format text not null check (format in ('league', 'knockout')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.tournament_teams (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  idx int not null,
  name text not null check (char_length(name) between 1 and 30),
  unique (tournament_id, idx)
);
create table public.tournament_team_members (
  team_id uuid not null references public.tournament_teams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (team_id, user_id)
);
create table public.tournament_fixtures (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments(id) on delete cascade,
  round int not null check (round >= 1),
  slot int not null check (slot >= 0),
  home_team uuid references public.tournament_teams(id) on delete cascade,
  away_team uuid references public.tournament_teams(id) on delete cascade,
  home_score int check (home_score between 0 and 99),
  away_score int check (away_score between 0 and 99),
  winner_team uuid references public.tournament_teams(id) on delete set null,
  unique (tournament_id, round, slot)
);
alter table public.tournaments enable row level security;
alter table public.tournament_teams enable row level security;
alter table public.tournament_team_members enable row level security;
alter table public.tournament_fixtures enable row level security;
revoke all on public.tournaments, public.tournament_teams, public.tournament_team_members, public.tournament_fixtures from anon, authenticated;
grant select on public.tournaments, public.tournament_teams, public.tournament_team_members, public.tournament_fixtures to authenticated;

create policy tournaments_read on public.tournaments for select to authenticated using (is_group_member(group_id));
create policy tournament_teams_read on public.tournament_teams for select to authenticated
  using (exists (select 1 from tournaments t where t.id = tournament_id and is_group_member(t.group_id)));
create policy tournament_team_members_read on public.tournament_team_members for select to authenticated
  using (exists (select 1 from tournament_teams tt join tournaments t on t.id = tt.tournament_id where tt.id = team_id and is_group_member(t.group_id)));
create policy tournament_fixtures_read on public.tournament_fixtures for select to authenticated
  using (exists (select 1 from tournaments t where t.id = tournament_id and is_group_member(t.group_id)));

-- Eleme: kazananı bir üst turdaki maça yerleştirir (çift slot ev sahibi, tek slot deplasman).
create or replace function public._advance_knockout(p_fixture uuid) returns void
language plpgsql security definer set search_path = public as $$
declare f tournament_fixtures;
begin
  select * into f from tournament_fixtures where id = p_fixture;
  if f.winner_team is null then return; end if;
  if f.slot % 2 = 0 then
    update tournament_fixtures set home_team = f.winner_team where tournament_id = f.tournament_id and round = f.round + 1 and slot = f.slot / 2;
  else
    update tournament_fixtures set away_team = f.winner_team where tournament_id = f.tournament_id and round = f.round + 1 and slot = f.slot / 2;
  end if;
end $$;

create or replace function public.create_tournament(p_group uuid, p_name text, p_format text, p_teams jsonb, p_fixtures jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  t_id uuid;
  n int := jsonb_array_length(coalesce(p_teams, '[]'));
  team jsonb;
  i int := 0;
  u text;
  fx jsonb;
  ids uuid[] := '{}';
  seen uuid[] := '{}';
  new_id uuid;
begin
  if not is_group_admin(p_group) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_format not in ('league', 'knockout') then raise exception 'bad_format'; end if;
  if n < 2 or n > 16 then raise exception 'team_count'; end if;
  insert into tournaments (group_id, name, format, created_by) values (p_group, trim(p_name), p_format, auth.uid()) returning id into t_id;
  for team in select * from jsonb_array_elements(p_teams) loop
    insert into tournament_teams (tournament_id, idx, name) values (t_id, i, trim(team->>'name')) returning id into new_id;
    ids := ids || new_id;
    for u in select * from jsonb_array_elements_text(coalesce(team->'members', '[]')) loop
      if not exists (select 1 from group_members where group_id = p_group and user_id = u::uuid) then raise exception 'not_member'; end if;
      if u::uuid = any(seen) then raise exception 'duplicate_member'; end if;
      seen := seen || u::uuid;
      insert into tournament_team_members (team_id, user_id) values (new_id, u::uuid);
    end loop;
    i := i + 1;
  end loop;
  for fx in select * from jsonb_array_elements(coalesce(p_fixtures, '[]')) loop
    if (fx->>'home') is not null and ((fx->>'home')::int < 0 or (fx->>'home')::int >= n) then raise exception 'bad_fixture'; end if;
    if (fx->>'away') is not null and ((fx->>'away')::int < 0 or (fx->>'away')::int >= n) then raise exception 'bad_fixture'; end if;
    insert into tournament_fixtures (tournament_id, round, slot, home_team, away_team)
    values (t_id, (fx->>'round')::int, (fx->>'slot')::int,
            case when fx->>'home' is null then null else ids[(fx->>'home')::int + 1] end,
            case when fx->>'away' is null then null else ids[(fx->>'away')::int + 1] end);
  end loop;
  -- Bay geçenler bir üst tura
  if p_format = 'knockout' then
    update tournament_fixtures set winner_team = home_team
      where tournament_id = t_id and round = 1 and away_team is null and home_team is not null;
    perform _advance_knockout(id) from tournament_fixtures where tournament_id = t_id and round = 1 and away_team is null and home_team is not null;
  end if;
  return t_id;
end $$;

create or replace function public.set_fixture_result(p_fixture uuid, p_home int, p_away int, p_winner uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  f tournament_fixtures;
  t tournaments;
  w uuid;
begin
  select * into f from tournament_fixtures where id = p_fixture for update;
  if not found then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into t from tournaments where id = f.tournament_id;
  if not is_group_admin(t.group_id) then raise exception 'forbidden' using errcode = '42501'; end if;
  if f.home_team is null or f.away_team is null then raise exception 'teams_not_set'; end if;
  if p_home is null or p_away is null or p_home not between 0 and 99 or p_away not between 0 and 99 then raise exception 'bad_value'; end if;
  if t.format = 'knockout' then
    if exists (select 1 from tournament_fixtures where tournament_id = f.tournament_id and round = f.round + 1 and slot = f.slot / 2 and home_score is not null) then
      raise exception 'next_played';
    end if;
    w := case when p_home > p_away then f.home_team when p_away > p_home then f.away_team else p_winner end;
    if w is null or w not in (f.home_team, f.away_team) then raise exception 'winner_required'; end if;
  end if;
  update tournament_fixtures set home_score = p_home, away_score = p_away, winner_team = w where id = p_fixture;
  if t.format = 'knockout' then perform _advance_knockout(p_fixture); end if;
end $$;

revoke execute on function public._advance_knockout(uuid) from public, anon, authenticated;
revoke execute on function public.create_tournament(uuid, text, text, jsonb, jsonb), public.set_fixture_result(uuid, int, int, uuid) from public, anon;
grant execute on function public.create_tournament(uuid, text, text, jsonb, jsonb), public.set_fixture_result(uuid, int, int, uuid) to authenticated;
