-- Oyunlar: "Kim daha iyi?" düelloları ve aylık kadro ligi.

-- Bir üye aynı ikili için tek oy tutar (fikrini değiştirebilir). Oy veren gizli: tabloya doğrudan erişim yok.
create table public.duel_votes (
  group_id uuid not null references public.groups(id) on delete cascade,
  voter uuid not null references public.profiles(id) on delete cascade,
  player_lo uuid not null references public.profiles(id) on delete cascade,
  player_hi uuid not null references public.profiles(id) on delete cascade,
  winner uuid not null references public.profiles(id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (group_id, voter, player_lo, player_hi),
  check (player_lo < player_hi),
  check (winner in (player_lo, player_hi))
);
alter table public.duel_votes enable row level security;
revoke all on public.duel_votes from anon, authenticated;

create or replace function public.vote_duel(p_group uuid, p_winner uuid, p_loser uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_group_member(p_group) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_winner = p_loser then raise exception 'same_player'; end if;
  if auth.uid() in (p_winner, p_loser) then raise exception 'self_vote'; end if;
  if (select count(*) from group_members where group_id = p_group and user_id in (p_winner, p_loser)) < 2 then
    raise exception 'not_member';
  end if;
  insert into duel_votes (group_id, voter, player_lo, player_hi, winner)
  values (p_group, auth.uid(), least(p_winner, p_loser), greatest(p_winner, p_loser), p_winner)
  on conflict (group_id, voter, player_lo, player_hi) do update set winner = excluded.winner, updated_at = now();
end $$;

create or replace function public.duel_results(p_group uuid) returns table (winner uuid, loser uuid)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_group_member(p_group) then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
    select d.winner, case when d.winner = d.player_lo then d.player_hi else d.player_lo end
    from duel_votes d
    where d.group_id = p_group
      and exists (select 1 from group_members gm where gm.group_id = p_group and gm.user_id = d.player_lo)
      and exists (select 1 from group_members gm where gm.group_id = p_group and gm.user_id = d.player_hi);
end $$;

-- Kadro ligi: her üye her ay en fazla 5 oyuncu seçer. Ayın ilk maçı başlayınca kurulmuş kadro değişmez;
-- kadrosu olmayan ay ortasında da kurabilir.
create table public.fantasy_squads (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  month date not null,
  players uuid[] not null check (cardinality(players) between 1 and 5),
  -- Ay ortasında kurulan kadro yalnızca bundan sonraki maçlardan puan alır.
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id, month)
);
alter table public.fantasy_squads enable row level security;
revoke all on public.fantasy_squads from anon, authenticated;
grant select on public.fantasy_squads to authenticated;
create policy fantasy_squads_read on public.fantasy_squads for select to authenticated using (is_group_member(group_id));

create or replace function public.set_fantasy_squad(p_group uuid, p_players uuid[]) returns void
language plpgsql security definer set search_path = public as $$
declare
  m_start timestamptz := date_trunc('month', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul';
  uniq uuid[];
begin
  if not is_group_member(p_group) then raise exception 'forbidden' using errcode = '42501'; end if;
  select array_agg(distinct x) into uniq from unnest(coalesce(p_players, '{}')) x;
  if uniq is null or cardinality(uniq) > 5 then raise exception 'squad_size'; end if;
  if exists (select 1 from unnest(uniq) x where not exists (select 1 from group_members where group_id = p_group and user_id = x)) then
    raise exception 'not_member';
  end if;
  if exists (select 1 from fantasy_squads where group_id = p_group and user_id = auth.uid() and month = (m_start at time zone 'Europe/Istanbul')::date)
     and exists (select 1 from matches where group_id = p_group and starts_at >= m_start and starts_at <= now()) then
    raise exception 'locked';
  end if;
  insert into fantasy_squads (group_id, user_id, month, players)
  values (p_group, auth.uid(), (m_start at time zone 'Europe/Istanbul')::date, uniq)
  on conflict (group_id, user_id, month) do update set players = excluded.players, updated_at = now();
end $$;

revoke execute on function public.vote_duel(uuid, uuid, uuid), public.duel_results(uuid), public.set_fantasy_squad(uuid, uuid[]) from public, anon;
grant execute on function public.vote_duel(uuid, uuid, uuid), public.duel_results(uuid), public.set_fantasy_squad(uuid, uuid[]) to authenticated;
