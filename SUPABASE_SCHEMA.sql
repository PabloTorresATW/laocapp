-- La Ocapp — esquema inicial para una ludoteca compartida.
-- Ejecutar en el SQL Editor de un proyecto Supabase cuando llegue la etapa de sincronización.
-- Por seguridad, las políticas RLS quedan habilitadas pero sin políticas de escritura abiertas.
-- Antes de conectar la app, definir autenticación y membresía del grupo.

create extension if not exists pgcrypto;

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null,
  note text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (group_id, name)
);


create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null,
  emoji text not null default '🏆',
  created_at timestamptz not null default now(),
  unique (group_id, name)
);

create table if not exists public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete restrict,
  primary key (team_id, player_id)
);

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  name text not null,
  owner text,
  mode text not null default 'competitive' check (mode in ('competitive','cooperative','semi')),
  min_players integer not null default 1 check (min_players > 0),
  max_players integer not null default 4 check (max_players >= min_players),
  supports_teams boolean not null default false,
  min_age integer check (min_age is null or min_age >= 0),
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  genres text[] not null default '{}',
  image_url text,
  bgg_id bigint,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  game_id uuid references public.games(id) on delete set null,
  played_on date not null default current_date,
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  timer_used boolean not null default true,
  outcome text not null default 'none' check (outcome in ('victory','group-win','team-win','defeat','draw','none')),
  winner_type text check (winner_type in ('player','team','group')),
  winner_player_id uuid references public.players(id) on delete set null,
  winner_team_id uuid references public.teams(id) on delete set null,
  winner_label text,
  winner_emoji text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.session_players (
  session_id uuid not null references public.game_sessions(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete restrict,
  team_name text,
  score numeric,
  is_winner boolean not null default false,
  primary key (session_id, player_id)
);

create index if not exists games_group_name_idx on public.games(group_id, name);
create index if not exists players_group_name_idx on public.players(group_id, name);
create index if not exists sessions_group_date_idx on public.game_sessions(group_id, played_on desc);
create index if not exists sessions_game_idx on public.game_sessions(game_id);
create index if not exists session_players_player_idx on public.session_players(player_id);

alter table public.groups enable row level security;
alter table public.players enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.games enable row level security;
alter table public.game_sessions enable row level security;
alter table public.session_players enable row level security;

-- NOTA: no se crean políticas anon/authenticated deliberadamente.
-- La siguiente iteración debe incorporar membresías de grupo y políticas RLS
-- que limiten lectura/escritura a los integrantes autorizados.
