-- Çevrimdışı oyunların skorları: hesap + oyun + hafta başına en iyi skor.
create table public.arcade_scores (
  user_id uuid not null references public.profiles(id) on delete cascade,
  game text not null check (game in ('penalty', 'freekick', 'save', 'juggle')),
  -- Haftanın pazartesisi (Türkiye saati).
  week date not null,
  best int not null check (best between 1 and 1000000),
  achieved_at timestamptz not null,
  primary key (user_id, game, week)
);
alter table public.arcade_scores enable row level security;
-- Doğrudan erişim yok; okuma ve yazma yalnızca aşağıdaki fonksiyonlarla.
revoke all on public.arcade_scores from anon, authenticated;

-- Telefon skoru sonradan gönderebilir, bu yüzden oynanma anını da bildirir. Tekrar gönderim zararsızdır.
create or replace function public.submit_arcade_score(p_game text, p_score int, p_played_at timestamptz) returns void
language plpgsql security definer set search_path = public as $$
declare
  played timestamptz := least(coalesce(p_played_at, now()), now());
begin
  if auth.uid() is null then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into arcade_scores as s (user_id, game, week, best, achieved_at)
  values (auth.uid(), p_game, date_trunc('week', played at time zone 'Europe/Istanbul')::date, p_score, played)
  on conflict (user_id, game, week) do update set best = excluded.best, achieved_at = excluded.achieved_at
    where excluded.best > s.best;
end $$;

-- p_group verilmezse en az bir ortak grupta olduğum herkes ve ben.
create or replace function public.arcade_leaderboard(p_game text, p_group uuid default null, p_weekly boolean default true)
returns table (user_id uuid, name text, avatar_url text, best int)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or (p_group is not null and not is_group_member(p_group)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    with people as (
      select auth.uid() as id
      union
      select gm.user_id from group_members gm
      where case when p_group is not null then gm.group_id = p_group
                 else gm.group_id in (select mine.group_id from group_members mine where mine.user_id = auth.uid()) end
    ), top as (
      select distinct on (s.user_id) s.user_id as id, s.best, s.achieved_at
      from arcade_scores s join people on people.id = s.user_id
      where s.game = p_game
        and (not p_weekly or s.week = date_trunc('week', now() at time zone 'Europe/Istanbul')::date)
      order by s.user_id, s.best desc, s.achieved_at
    )
    -- Engellediğim kişinin lakabı ve fotoğrafı gelmez.
    select t.id, case when b.blocked_id is null then coalesce(pr.nickname, pr.display_name) else pr.display_name end,
           case when b.blocked_id is null then pr.avatar_url end, t.best
    from top t join profiles pr on pr.id = t.id
    left join blocks b on b.blocker_id = auth.uid() and b.blocked_id = t.id
    order by t.best desc, t.achieved_at, t.id
    limit 100;
end $$;

revoke execute on function public.submit_arcade_score(text, int, timestamptz), public.arcade_leaderboard(text, uuid, boolean) from public, anon;
grant execute on function public.submit_arcade_score(text, int, timestamptz), public.arcade_leaderboard(text, uuid, boolean) to authenticated;
