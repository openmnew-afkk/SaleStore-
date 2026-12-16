-- =============================================================================
-- AURA HOME — Возрождение Особняка (Match-3 + Ремонт «До и После»)
-- Supabase PostgreSQL Schema (Stage 0 Foundation)
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Telegram Users (Verified via HMAC-SHA256 initData)
-- -----------------------------------------------------------------------------
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  telegram_id bigint not null unique,
  username text,
  first_name text not null,
  photo_url text,
  role text not null default 'participant'
    check (role in ('participant', 'creator', 'admin')),
  bonus_tickets integer not null default 0 check (bonus_tickets >= 0),
  is_pro boolean not null default false,
  pro_until timestamptz,
  creator_credits integer not null default 2 check (creator_credits >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_users_telegram_id on public.users (telegram_id);

-- -----------------------------------------------------------------------------
-- 2. Game Profiles (Levels, Stars, Coins, Lives Timer, Boosters, Settings)
-- -----------------------------------------------------------------------------
create table if not exists public.game_profiles (
  user_id uuid primary key references public.users (id) on delete cascade,
  telegram_id bigint not null unique,
  current_level integer not null default 1 check (current_level >= 1),
  stars integer not null default 3 check (stars >= 0),
  coins integer not null default 500 check (coins >= 0),
  lives integer not null default 5 check (lives >= 0 and lives <= 5),
  lives_updated_at timestamptz not null default now(),
  active_room_id text not null default 'living_room',
  boosters_json jsonb not null default '{"hammer":2,"glove":2,"shuffle":2}'::jsonb,
  settings_json jsonb not null default '{"sound":true,"music":true,"haptics":true}'::jsonb,
  save_version integer not null default 1 check (save_version >= 1),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 3. Room Renovation States (Unlocked Rooms & Selected Furniture Styles)
-- -----------------------------------------------------------------------------
create table if not exists public.game_room_states (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  room_id text not null,
  unlocked boolean not null default false,
  completed boolean not null default false,
  slots_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint game_room_states_user_room_unique unique (user_id, room_id)
);

create index if not exists idx_game_room_states_user on public.game_room_states (user_id);

-- -----------------------------------------------------------------------------
-- 4. Daily Rewards Streak
-- -----------------------------------------------------------------------------
create table if not exists public.game_daily_rewards (
  user_id uuid primary key references public.users (id) on delete cascade,
  streak_day integer not null default 0 check (streak_day >= 0),
  last_claimed_at timestamptz
);

-- -----------------------------------------------------------------------------
-- 5. Row Level Security (All writes go through Vercel /api Service Role)
-- -----------------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.game_profiles enable row level security;
alter table public.game_room_states enable row level security;
alter table public.game_daily_rewards enable row level security;
