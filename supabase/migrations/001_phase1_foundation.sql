-- ============================================================================
-- عيلة درس الكتاب (Bible Study Family) — Phase 1 Foundation Migration
-- File: supabase/migrations/001_phase1_foundation.sql
-- ============================================================================

-- 1. Core Tables
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  avatar_url text not null default '',
  preferred_lang text not null default 'ar' check (preferred_lang in ('ar', 'en')),
  preferred_theme text not null default 'auto' check (preferred_theme in ('light', 'dark', 'auto')),
  eye_comfort boolean not null default false,
  font_scale numeric(3,2) not null default 1.00,
  seasonal_effects_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('member', 'admin', 'super_admin')),
  assigned_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text not null,
  motto_ar text not null default '',
  motto_en text not null default '',
  emblem_color text not null default '#5C162E',
  logo_url text not null default '/logo.png',
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  team_id text not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique (team_id, user_id)
);

create table if not exists public.app_settings (
  id text primary key default 'default',
  active_season text not null default 'christmas'
    check (active_season in ('regular', 'christmas', 'holy_week', 'easter', 'custom')),
  custom_bg_url text not null default '',
  overlay_opacity numeric(3,2) not null default 0.45 check (overlay_opacity >= 0 and overlay_opacity <= 0.90),
  auto_schedule_enabled boolean not null default false,
  timezone text not null default 'Africa/Cairo',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_table text not null,
  target_id text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_user_roles_role on public.user_roles(role);
create index if not exists idx_team_members_user on public.team_members(user_id);
create index if not exists idx_team_members_team on public.team_members(team_id);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

-- 2. Role Helper Functions (Database-level RBAC)
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role = 'super_admin'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = auth.uid()
      and role in ('admin', 'super_admin')
  );
$$;

-- 3. Automatic Profile + Default Role Trigger on Signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'member')
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.app_settings enable row level security;
alter table public.audit_logs enable row level security;

-- profiles policies
drop policy if exists "Users read own profile or admins read all" on public.profiles;
create policy "Users read own profile or admins read all"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- user_roles policies
drop policy if exists "Users read own role or admins read all" on public.user_roles;
create policy "Users read own role or admins read all"
  on public.user_roles for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Only super_admin manages roles" on public.user_roles;
create policy "Only super_admin manages roles"
  on public.user_roles for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- teams policies
drop policy if exists "Anyone authenticated reads teams" on public.teams;
create policy "Anyone authenticated reads teams"
  on public.teams for select
  using (true);

drop policy if exists "Only super_admin manages teams" on public.teams;
create policy "Only super_admin manages teams"
  on public.teams for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- team_members policies
drop policy if exists "Read team memberships" on public.team_members;
create policy "Read team memberships"
  on public.team_members for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admins manage team memberships" on public.team_members;
create policy "Admins manage team memberships"
  on public.team_members for all
  using (public.is_admin())
  with check (public.is_admin());

-- app_settings policies
drop policy if exists "Public reads app_settings" on public.app_settings;
create policy "Public reads app_settings"
  on public.app_settings for select
  using (true);

drop policy if exists "Only super_admin updates app_settings" on public.app_settings;
create policy "Only super_admin updates app_settings"
  on public.app_settings for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- audit_logs policies
drop policy if exists "Admins read audit_logs" on public.audit_logs;
create policy "Admins read audit_logs"
  on public.audit_logs for select
  using (public.is_admin());

drop policy if exists "Admins insert audit_logs" on public.audit_logs;
create policy "Admins insert audit_logs"
  on public.audit_logs for insert
  with check (public.is_admin());

-- 5. Storage Bucket for Seasonal Backgrounds
insert into storage.buckets (id, name, public)
values ('seasonal-backgrounds', 'seasonal-backgrounds', true)
on conflict (id) do nothing;

drop policy if exists "Public read seasonal-backgrounds" on storage.objects;
create policy "Public read seasonal-backgrounds"
  on storage.objects for select
  using (bucket_id = 'seasonal-backgrounds');

drop policy if exists "Super admin upload seasonal-backgrounds" on storage.objects;
create policy "Super admin upload seasonal-backgrounds"
  on storage.objects for insert
  with check (bucket_id = 'seasonal-backgrounds' and public.is_super_admin());

drop policy if exists "Super admin update seasonal-backgrounds" on storage.objects;
create policy "Super admin update seasonal-backgrounds"
  on storage.objects for update
  using (bucket_id = 'seasonal-backgrounds' and public.is_super_admin());

drop policy if exists "Super admin delete seasonal-backgrounds" on storage.objects;
create policy "Super admin delete seasonal-backgrounds"
  on storage.objects for delete
  using (bucket_id = 'seasonal-backgrounds' and public.is_super_admin());

-- 6. Seed Default app_settings
insert into public.app_settings (id, active_season, custom_bg_url, overlay_opacity, auto_schedule_enabled, timezone)
values ('default', 'christmas', '', 0.45, false, 'Africa/Cairo')
on conflict (id) do nothing;
