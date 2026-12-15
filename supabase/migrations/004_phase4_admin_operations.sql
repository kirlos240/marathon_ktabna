-- ============================================================================
-- عيلة درس الكتاب (Bible Study Family) — Phase 4 Administration Migration
-- File: supabase/migrations/004_phase4_admin_operations.sql
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- 1. Attendance Sessions & Records
create table if not exists public.attendance_sessions (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text not null,
  session_date date not null default current_date,
  qr_code_token text not null unique,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.attendance_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.attendance_sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  method text not null default 'manual' check (method in ('qr', 'manual')),
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (session_id, user_id)
);

-- 2. Follow-Up Tasks (Absence Tracking)
create table if not exists public.follow_up_tasks (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  assigned_to uuid references public.profiles(id) on delete set null,
  reason text not null default '',
  status text not null default 'open' check (status in ('open', 'contacted', 'resolved')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

-- 3. Events, RSVP & Family Photo Album
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text not null,
  description_ar text not null default '',
  description_en text not null default '',
  event_date timestamptz not null default now(),
  location text not null default '',
  capacity integer not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create table if not exists public.event_photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete cascade,
  photo_url text not null,
  caption text not null default '',
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Admin Tasks & Private Admin Notes
create table if not exists public.admin_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  assigned_to uuid references public.profiles(id) on delete set null,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  due_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_notes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  note_text text not null,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_attendance_rec_session on public.attendance_records(session_id);
create index if not exists idx_attendance_rec_user on public.attendance_records(user_id);
create index if not exists idx_event_reg_event on public.event_registrations(event_id);

-- Enable RLS & Explicit GRANTs
alter table public.attendance_sessions enable row level security;
alter table public.attendance_records enable row level security;
alter table public.follow_up_tasks enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;
alter table public.event_photos enable row level security;
alter table public.admin_tasks enable row level security;
alter table public.admin_notes enable row level security;

grant select on public.events, public.event_photos to anon;
grant select, insert, update, delete on public.attendance_sessions, public.attendance_records, public.follow_up_tasks, public.events, public.event_registrations, public.event_photos, public.admin_tasks, public.admin_notes to authenticated;

-- RLS Policies
drop policy if exists "Read attendance_sessions" on public.attendance_sessions;
create policy "Read attendance_sessions" on public.attendance_sessions for select using (auth.role() = 'authenticated');
drop policy if exists "Admin manage attendance_sessions" on public.attendance_sessions;
create policy "Admin manage attendance_sessions" on public.attendance_sessions for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Read own or admin attendance_records" on public.attendance_records;
create policy "Read own or admin attendance_records" on public.attendance_records for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Insert attendance_records" on public.attendance_records;
create policy "Insert attendance_records" on public.attendance_records for insert with check (auth.uid() = user_id or public.is_admin());
drop policy if exists "Admin delete attendance_records" on public.attendance_records;
create policy "Admin delete attendance_records" on public.attendance_records for delete using (public.is_admin());

drop policy if exists "Admin manage follow_up_tasks" on public.follow_up_tasks;
create policy "Admin manage follow_up_tasks" on public.follow_up_tasks for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read events" on public.events;
create policy "Public read events" on public.events for select using (true);
drop policy if exists "Admin manage events" on public.events;
create policy "Admin manage events" on public.events for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Read event_registrations" on public.event_registrations;
create policy "Read event_registrations" on public.event_registrations for select using (auth.role() = 'authenticated');
drop policy if exists "Users manage own RSVP" on public.event_registrations;
create policy "Users manage own RSVP" on public.event_registrations for insert with check (auth.uid() = user_id);
drop policy if exists "Users cancel own RSVP" on public.event_registrations;
create policy "Users cancel own RSVP" on public.event_registrations for delete using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Public read event_photos" on public.event_photos;
create policy "Public read event_photos" on public.event_photos for select using (true);
drop policy if exists "Admin manage event_photos" on public.event_photos;
create policy "Admin manage event_photos" on public.event_photos for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin manage admin_tasks" on public.admin_tasks;
create policy "Admin manage admin_tasks" on public.admin_tasks for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admin only admin_notes" on public.admin_notes;
create policy "Admin only admin_notes" on public.admin_notes for all using (public.is_admin()) with check (public.is_admin());

-- Seed Event
insert into public.events (title_ar, title_en, description_ar, description_en, event_date, location, capacity)
values ('يوم روحي لعيلة درس الكتاب', 'Bible Study Family Spiritual Day', 'لقاء شركة، تسبيح، ودراسة كتابية للجميع.', 'Fellowship, praise, and Bible study for everyone.', now() + interval '7 days', 'مبنى الخدمات - الدور الثاني', 80)
on conflict do nothing;
