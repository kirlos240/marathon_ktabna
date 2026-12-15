-- ============================================================================
-- ماراثون كتابنا (Our Bible Marathon) — Supabase PostgreSQL Schema + RLS + Seeds
-- Run this entire script inside Supab0000000ase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create table if not exists public.app_config (
  id text primary key default 'default',
  marathon_start_date date not null default '2026-11-25',
  admin_username text not null default 'kirlos',
  admin_password text not null default 'ADMIN43',
  custom_logo_url text,
  custom_bg_url text,
  unlock_all_override boolean not null default false,
  rank_names jsonb not null default '[]'::jsonb,
  stat_names jsonb not null default '{}'::jsonb,
  sub_admins jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.teams (
  id text primary key,
  name_ar text not null,
  name_en text not null,
  motto_ar text not null default '',
  motto_en text not null default '',
  emblem_color text not null default '#5C162E',
  logo_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.users (
  id text primary key,
  player_code text unique not null,
  name text not null,
  whatsapp text not null,
  email text not null default '',
  password text not null,
  role text not null default 'player',
  approval_status text not null default 'pending',
  team_id text references public.teams(id) on delete set null,
  points integer not null default 50,
  talents integer not null default 20,
  current_stage integer not null default 1,
  daily_streak integer not null default 0,
  answer_streak integer not null default 0,
  last_completed_date date,
  warrior_abilities jsonb not null default '{"shieldOfFaith":1,"swordOfSpirit":1,"beltOfTruth":1,"helmetOfSalvation":1}'::jsonb,
  warrior_stats jsonb not null default '{"knowledge":25,"speed":25,"wisdom":25,"consistency":25}'::jsonb,
  unlocked_witnesses jsonb not null default '[]'::jsonb,
  completed_stages jsonb not null default '{}'::jsonb,
  claimed_readings jsonb not null default '[]'::jsonb,
  claimed_tasks jsonb not null default '[]'::jsonb,
  redeemed_coupons jsonb not null default '[]'::jsonb,
  inventory jsonb not null default '{}'::jsonb,
  favorites jsonb not null default '[]'::jsonb,
  finisher_rank integer,
  onboarding_seen boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.stages (
  id integer primary key,
  day_number integer not null,
  visibility_mode text not null default 'auto',
  is_boss boolean not null default false,
  boss_title_ar text,
  boss_title_en text,
  title_ar text not null,
  title_en text not null,
  theme_ar text not null,
  theme_en text not null,
  story_ar text not null,
  story_en text not null,
  reading jsonb not null,
  questions jsonb not null,
  witness jsonb not null,
  reading_points integer not null default 35,
  reading_talents integer not null default 5,
  base_points integer not null default 110,
  base_talents integer not null default 15
);

create table if not exists public.store_items (
  id text primary key,
  inventory_key text,
  category text not null,
  name_ar text not null,
  name_en text not null,
  desc_ar text not null,
  desc_en text not null,
  cost_talents integer not null,
  icon_name text not null
);

create table if not exists public.coupons (
  code text primary key,
  talents_bonus integer not null default 20,
  points_bonus integer not null default 100,
  label_ar text not null,
  label_en text not null,
  active boolean not null default true
);

create table if not exists public.question_reports (
  id text primary key,
  stage_id integer not null,
  question_id text not null,
  question_text text not null,
  user_id text not null,
  user_name text not null,
  player_code text not null,
  reason text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists public.admin_messages (
  id text primary key,
  user_id text not null,
  user_name text not null,
  player_code text not null,
  subject text not null,
  body text not null,
  reply text,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

create table if not exists public.team_messages (
  id text primary key,
  team_id text not null references public.teams(id) on delete cascade,
  user_id text not null,
  user_name text not null,
  player_code text not null,
  role text not null default 'player',
  text text not null,
  created_at timestamptz not null default now()
);

-- Enable Realtime on team_messages & admin_messages
do $$
begin
  alter publication supabase_realtime add table public.team_messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.admin_messages;
exception when duplicate_object then null;
end $$;

-- Row Level Security (RLS) Policies for client app access
alter table public.app_config enable row level security;
alter table public.teams enable row level security;
alter table public.users enable row level security;
alter table public.stages enable row level security;
alter table public.store_items enable row level security;
alter table public.coupons enable row level security;
alter table public.question_reports enable row level security;
alter table public.admin_messages enable row level security;
alter table public.team_messages enable row level security;

drop policy if exists "Public app_config access" on public.app_config;
create policy "Public app_config access" on public.app_config for all using (true) with check (true);

drop policy if exists "Public teams access" on public.teams;
create policy "Public teams access" on public.teams for all using (true) with check (true);

drop policy if exists "Public users access" on public.users;
create policy "Public users access" on public.users for all using (true) with check (true);

drop policy if exists "Public stages access" on public.stages;
create policy "Public stages access" on public.stages for all using (true) with check (true);

drop policy if exists "Public store_items access" on public.store_items;
create policy "Public store_items access" on public.store_items for all using (true) with check (true);

drop policy if exists "Public coupons access" on public.coupons;
create policy "Public coupons access" on public.coupons for all using (true) with check (true);

drop policy if exists "Public question_reports access" on public.question_reports;
create policy "Public question_reports access" on public.question_reports for all using (true) with check (true);

drop policy if exists "Public admin_messages access" on public.admin_messages;
create policy "Public admin_messages access" on public.admin_messages for all using (true) with check (true);

drop policy if exists "Public team_messages access" on public.team_messages;
create policy "Public team_messages access" on public.team_messages for all using (true) with check (true);

-- Storage bucket + policies for custom logo & backgrounds
insert into storage.buckets (id, name, public)
values ('marathon-assets', 'marathon-assets', true)
on conflict (id) do nothing;

drop policy if exists "Public read marathon-assets" on storage.objects;
create policy "Public read marathon-assets"
on storage.objects for select
using (bucket_id = 'marathon-assets');

drop policy if exists "Public upload marathon-assets" on storage.objects;
create policy "Public upload marathon-assets"
on storage.objects for insert
with check (bucket_id = 'marathon-assets');

drop policy if exists "Public update marathon-assets" on storage.objects;
create policy "Public update marathon-assets"
on storage.objects for update
using (bucket_id = 'marathon-assets');

-- Explicit Postgres table & schema grants for anon / authenticated roles
alter table public.users add column if not exists approval_status text not null default 'approved';
alter table public.app_config add column if not exists admin_username text not null default 'kirlos';
alter table public.app_config add column if not exists sub_admins jsonb not null default '[]'::jsonb;
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to anon, authenticated;
grant all on all sequences in schema public to anon, authenticated;

