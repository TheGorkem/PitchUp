create type public.position as enum ('gk','def','mid','fwd');
create type public.group_role as enum ('admin','member');
create type public.group_visibility as enum ('closed','open');
create type public.match_status as enum ('planned','live','ended','finalized');
create type public.participant_role as enum ('player','guest','spectator');
create type public.attendance as enum ('going','not_going','waitlist');
create type public.team_side as enum ('A','B');
create type public.dispute_status as enum ('open','resolved','dismissed','expired');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30),
  avatar_url text,
  preferred_position public.position,
  created_at timestamptz not null default now()
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 50),
  visibility public.group_visibility not null default 'closed',
  invite_code text unique not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.group_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  venue_name text not null,
  venue_address text,
  map_url text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  players_per_team int not null check (players_per_team between 4 and 11),
  fee_note text,
  formation_a text,
  formation_b text,
  status public.match_status not null default 'planned',
  scorekeeper_id uuid references public.profiles(id) on delete set null,
  started_at timestamptz,
  ended_at timestamptz,
  teams_locked boolean not null default false,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index on public.matches (group_id, starts_at);

create table public.match_participants (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  guest_name text,
  role public.participant_role not null,
  attendance public.attendance not null,
  team public.team_side,
  slot text,
  responded_at timestamptz not null default clock_timestamp(),
  unique (match_id, user_id),
  check ((role = 'guest') = (user_id is null)),
  check (user_id is not null or guest_name is not null)
);
create index on public.match_participants (match_id);

create table public.goal_events (
  id uuid primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  team public.team_side not null,
  scorer_id uuid not null references public.match_participants(id) on delete cascade,
  assist_id uuid references public.match_participants(id) on delete set null,
  key_pass_id uuid references public.match_participants(id) on delete set null,
  own_goal boolean not null default false,
  minute int,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index on public.goal_events (match_id);

create table public.event_disputes (
  id uuid primary key default gen_random_uuid(),
  goal_event_id uuid not null references public.goal_events(id) on delete cascade,
  raised_by uuid references public.profiles(id) on delete set null,
  note text,
  status public.dispute_status not null default 'open',
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table public.ratings (
  match_id uuid not null references public.matches(id) on delete cascade,
  rater_participant_id uuid not null references public.match_participants(id) on delete cascade,
  ratee_participant_id uuid not null references public.match_participants(id) on delete cascade,
  score int not null check (score between 1 and 10),
  created_at timestamptz not null default now(),
  primary key (match_id, rater_participant_id, ratee_participant_id),
  check (rater_participant_id <> ratee_participant_id)
);

create table public.match_player_scores (
  match_id uuid not null references public.matches(id) on delete cascade,
  participant_id uuid not null references public.match_participants(id) on delete cascade,
  score numeric(4,2),
  rater_count int not null default 0,
  counts_for_rating boolean not null default false,
  is_mvp boolean not null default false,
  primary key (match_id, participant_id)
);

create table public.player_group_stats (
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  rating numeric(4,2),
  rated_matches int not null default 0,
  matches int not null default 0,
  goals int not null default 0,
  assists int not null default 0,
  key_passes int not null default 0,
  mvps int not null default 0,
  last5 numeric[] not null default '{}',
  primary key (group_id, user_id)
);

create table public.push_tokens (
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null,
  platform text not null,
  primary key (user_id, token)
);

create table public.notifications (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index on public.notifications (sent_at) where sent_at is null;
