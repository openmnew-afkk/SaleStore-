-- =============================================================================
-- PRIZMA Telegram Mini App — Supabase PostgreSQL Schema & Storage (Stage 8)
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. Users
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

alter table public.users
  add column if not exists bonus_tickets integer not null default 0 check (bonus_tickets >= 0);
alter table public.users
  add column if not exists is_pro boolean not null default false;
alter table public.users
  add column if not exists pro_until timestamptz;
alter table public.users
  add column if not exists creator_credits integer not null default 2 check (creator_credits >= 0);

create index if not exists idx_users_telegram_id on public.users (telegram_id);

-- -----------------------------------------------------------------------------
-- 2. Giveaways
-- -----------------------------------------------------------------------------
create table if not exists public.giveaways (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  description text not null default '',
  image_url text,
  channels_json jsonb not null default '[]'::jsonb,
  ends_at timestamptz not null,
  winners_count integer not null default 1 check (winners_count >= 1),
  allow_referrals boolean not null default true,
  is_featured boolean not null default false,
  is_pro_only boolean not null default false,
  use_parallax boolean not null default true,
  tier text not null default 'standard'
    check (tier in ('free', 'standard', 'pro')),
  status text not null default 'active'
    check (status in ('draft', 'active', 'ended', 'cancelled')),
  created_at timestamptz not null default now()
);

alter table public.giveaways
  add column if not exists is_featured boolean not null default false;
alter table public.giveaways
  add column if not exists is_pro_only boolean not null default false;
alter table public.giveaways
  add column if not exists use_parallax boolean not null default true;
alter table public.giveaways
  add column if not exists tier text not null default 'standard'
    check (tier in ('free', 'standard', 'pro'));

create index if not exists idx_giveaways_creator_id on public.giveaways (creator_id);
create index if not exists idx_giveaways_status_ends_at on public.giveaways (status, ends_at);

-- -----------------------------------------------------------------------------
-- 3. Entries
-- -----------------------------------------------------------------------------
create table if not exists public.entries (
  id uuid primary key default gen_random_uuid(),
  giveaway_id uuid not null references public.giveaways (id) on delete cascade,
  user_id uuid not null references public.users (id) on delete cascade,
  tickets_count integer not null default 1 check (tickets_count >= 1),
  referred_by uuid references public.users (id) on delete set null,
  is_winner boolean not null default false,
  is_human_verified boolean not null default true,
  trust_score integer not null default 100 check (trust_score >= 0 and trust_score <= 100),
  created_at timestamptz not null default now(),
  constraint entries_giveaway_user_unique unique (giveaway_id, user_id),
  constraint entries_no_self_referral check (referred_by is null or referred_by <> user_id)
);

create index if not exists idx_entries_giveaway_id on public.entries (giveaway_id);
create index if not exists idx_entries_user_id on public.entries (user_id);
create index if not exists idx_entries_referred_by on public.entries (referred_by);
create index if not exists idx_entries_winners on public.entries (giveaway_id) where is_winner = true;

alter table public.entries
  add column if not exists is_human_verified boolean not null default true;
alter table public.entries
  add column if not exists trust_score integer not null default 100 check (trust_score >= 0 and trust_score <= 100);

-- -----------------------------------------------------------------------------
-- 4. Lucky Wheel Spins
-- -----------------------------------------------------------------------------
create table if not exists public.wheel_spins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  giveaway_id uuid references public.giveaways (id) on delete set null,
  reward_tickets integer not null check (reward_tickets >= 0 and reward_tickets <= 5),
  sector_index integer not null,
  source text not null default 'referral'
    check (source in ('referral', 'pro_weekly', 'promo')),
  created_at timestamptz not null default now()
);

create index if not exists idx_wheel_spins_user_id on public.wheel_spins (user_id, created_at desc);

-- -----------------------------------------------------------------------------
-- 5. Payments (Telegram Stars & SBP)
-- -----------------------------------------------------------------------------
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users (id) on delete cascade,
  provider text not null check (provider in ('telegram_stars', 'sbp')),
  product_type text not null
    check (product_type in ('pro_monthly', 'creator_standard', 'creator_pro_pack', 'featured_boost')),
  amount integer not null check (amount > 0),
  currency text not null check (currency in ('XTR', 'RUB')),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'cancelled')),
  external_id text,
  target_giveaway_id uuid references public.giveaways (id) on delete set null,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists idx_payments_user_id on public.payments (user_id, created_at desc);
create index if not exists idx_payments_status on public.payments (status);

-- -----------------------------------------------------------------------------
-- 5b. Support Messages (User -> Admin @MikySauce)
-- -----------------------------------------------------------------------------
create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users (id) on delete set null,
  telegram_id bigint not null,
  username text,
  first_name text not null,
  category text not null default 'question',
  message text not null,
  status text not null default 'open'
    check (status in ('open', 'replied', 'closed')),
  admin_reply text,
  created_at timestamptz not null default now(),
  replied_at timestamptz
);

create index if not exists idx_support_messages_created_at
  on public.support_messages (created_at desc);
create index if not exists idx_support_messages_status
  on public.support_messages (status);

-- -----------------------------------------------------------------------------
-- 6. Row Level Security (RLS)
-- -----------------------------------------------------------------------------
alter table public.users enable row level security;
alter table public.giveaways enable row level security;
alter table public.entries enable row level security;
alter table public.wheel_spins enable row level security;
alter table public.payments enable row level security;
alter table public.support_messages enable row level security;

drop policy if exists "Public read users display profile" on public.users;
create policy "Public read users display profile"
  on public.users
  for select
  using (true);

drop policy if exists "Public read active or ended giveaways" on public.giveaways;
create policy "Public read active or ended giveaways"
  on public.giveaways
  for select
  using (status in ('active', 'ended'));

drop policy if exists "Public read winner entries" on public.entries;
drop policy if exists "Public read entries for public giveaways" on public.entries;
create policy "Public read entries for public giveaways"
  on public.entries
  for select
  using (
    exists (
      select 1
      from public.giveaways g
      where g.id = entries.giveaway_id
        and g.status in ('active', 'ended')
    )
  );

drop policy if exists "Public read wheel spins stats" on public.wheel_spins;
create policy "Public read wheel spins stats"
  on public.wheel_spins
  for select
  using (true);

-- -----------------------------------------------------------------------------
-- 7. Supabase Storage Bucket: giveaways (Public prize covers)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'giveaways',
  'giveaways',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "Public read giveaway covers" on storage.objects;
create policy "Public read giveaway covers"
  on storage.objects
  for select
  using (bucket_id = 'giveaways');
