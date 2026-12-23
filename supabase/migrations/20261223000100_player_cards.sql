-- Oyuncu kartları: oyuncu 6 özelliğini (1–99) kendisi girer. Kart 3 kesinleşmiş maç boyunca geçicidir;
-- bu sürede grup üyeleri itiraz edebilir. Açık itiraz yoksa 3. maçta kilitlenir.
-- Aynı özelliğe değer öneren 2+ itiraz, önerilerin ortalamasını kendiliğinden uygular.
-- Performans kesintisi uygulamada hesaplanır; burada sadece girilen puanlar durur.

create table public.player_cards (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  position public.position not null,
  pace int not null check (pace between 1 and 99),
  stamina int not null check (stamina between 1 and 99),
  shooting int not null check (shooting between 1 and 99),
  finishing int not null check (finishing between 1 and 99),
  passing int not null check (passing between 1 and 99),
  defending int not null check (defending between 1 and 99),
  status text not null default 'provisional' check (status in ('provisional', 'locked')),
  window_matches int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.card_objections (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null,
  user_id uuid not null,
  attribute text not null check (attribute in ('pace', 'stamina', 'shooting', 'finishing', 'passing', 'defending')),
  raised_by uuid references public.profiles(id) on delete set null,
  note text not null check (char_length(note) between 1 and 300),
  suggested int check (suggested between 1 and 99),
  status text not null default 'open' check (status in ('open', 'resolved', 'applied')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  foreign key (group_id, user_id) references public.player_cards(group_id, user_id) on delete cascade
);
create unique index card_objections_one_open on public.card_objections (group_id, user_id, attribute, raised_by) where status = 'open';

alter table public.player_cards enable row level security;
alter table public.card_objections enable row level security;
revoke insert, update, delete on public.player_cards, public.card_objections from anon, authenticated;
create policy cards_read on public.player_cards for select to authenticated using (is_group_member(group_id));
create policy objections_read on public.card_objections for select to authenticated using (is_group_member(group_id));

create or replace function public.save_my_card(p_group uuid, p_card jsonb) returns public.player_cards
language plpgsql security definer set search_path = public as $$
declare
  old player_cards;
  c player_cards;
  a text;
begin
  if not is_group_member(p_group) then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into old from player_cards where group_id = p_group and user_id = auth.uid() for update;
  if found and old.status = 'locked' then raise exception 'card_locked'; end if;

  insert into player_cards (group_id, user_id, position, pace, stamina, shooting, finishing, passing, defending)
    values (p_group, auth.uid(), (p_card->>'position')::public.position, (p_card->>'pace')::int, (p_card->>'stamina')::int,
            (p_card->>'shooting')::int, (p_card->>'finishing')::int, (p_card->>'passing')::int, (p_card->>'defending')::int)
  on conflict (group_id, user_id) do update set position = excluded.position, pace = excluded.pace,
    stamina = excluded.stamina, shooting = excluded.shooting, finishing = excluded.finishing,
    passing = excluded.passing, defending = excluded.defending, window_matches = 0, updated_at = now()
  returning * into c;

  if old.user_id is not null then
    foreach a in array array['pace', 'stamina', 'shooting', 'finishing', 'passing', 'defending'] loop
      if (to_jsonb(old)->>a) is distinct from (to_jsonb(c)->>a) then
        update card_objections set status = 'resolved', closed_at = now()
          where group_id = p_group and user_id = auth.uid() and attribute = a and status = 'open';
      end if;
    end loop;
  end if;
  return c;
end $$;

create or replace function public.object_card(p_group uuid, p_user uuid, p_attribute text, p_note text, p_suggested int)
returns public.card_objections
language plpgsql security definer set search_path = public as $$
declare
  c player_cards;
  o card_objections;
  avg_val int;
begin
  if not is_group_member(p_group) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'own_card'; end if;
  if p_attribute not in ('pace', 'stamina', 'shooting', 'finishing', 'passing', 'defending') then raise exception 'bad_attribute'; end if;
  if coalesce(btrim(p_note), '') = '' then raise exception 'note_required'; end if;
  select * into c from player_cards where group_id = p_group and user_id = p_user for update;
  if not found then raise exception 'no_card'; end if;
  if c.status = 'locked' then raise exception 'card_locked'; end if;

  insert into card_objections (group_id, user_id, attribute, raised_by, note, suggested)
    values (p_group, p_user, p_attribute, auth.uid(), btrim(p_note), p_suggested) returning * into o;

  if (select count(*) from card_objections where group_id = p_group and user_id = p_user
        and attribute = p_attribute and status = 'open' and suggested is not null) >= 2 then
    select round(avg(suggested))::int into avg_val from card_objections
      where group_id = p_group and user_id = p_user and attribute = p_attribute and status = 'open' and suggested is not null;
    execute format('update player_cards set %I = $1, window_matches = 0, updated_at = now() where group_id = $2 and user_id = $3', p_attribute)
      using avg_val, p_group, p_user;
    update card_objections set status = 'applied', closed_at = now()
      where group_id = p_group and user_id = p_user and attribute = p_attribute and status = 'open';
    select * into o from card_objections where id = o.id;
  end if;
  return o;
end $$;

-- Skor kesinleşince o maçta takımda oynayan oyuncuların geçici kartları bir maç ilerler.
create or replace function public._advance_cards() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update player_cards c set window_matches = c.window_matches + 1
    from match_participants p
    where p.match_id = new.id and p.user_id = c.user_id and c.group_id = new.group_id
      and p.role = 'player' and p.attendance = 'going' and p.team is not null and c.status = 'provisional';
  update player_cards c set status = 'locked', updated_at = now()
    where c.group_id = new.group_id and c.status = 'provisional' and c.window_matches >= 3
      and not exists (select 1 from card_objections o where o.group_id = c.group_id and o.user_id = c.user_id and o.status = 'open');
  return new;
end $$;

create trigger matches_advance_cards after update of score_state on public.matches
  for each row when (new.score_state = 'confirmed' and old.score_state is distinct from 'confirmed')
  execute function public._advance_cards();

grant execute on function public.save_my_card(uuid, jsonb), public.object_card(uuid, uuid, text, text, int) to authenticated;
alter publication supabase_realtime add table public.player_cards;
