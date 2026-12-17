-- 012: Session Reading Tracker, Duration Metrics & Role-Based Audit Logs
-- Safe to re-run (idempotent)

grant usage on schema public to anon, authenticated;

-- 1. Daily Aggregated Engagement (for Regular Admin & Super Admin)
create table if not exists public.session_read_summary (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id text not null,
  read_date date not null default (now() at time zone 'Africa/Cairo')::date,
  has_read boolean not null default true,
  total_active_seconds int not null default 0,
  first_opened_at timestamptz not null default now(),
  last_active_at timestamptz not null default now(),
  unique (user_id, session_id, read_date)
);

create index if not exists idx_session_read_summary_lookup
  on public.session_read_summary (read_date, session_id, user_id);

grant select, insert, update on public.session_read_summary to authenticated;
alter table public.session_read_summary enable row level security;

drop policy if exists "Admins read session_read_summary" on public.session_read_summary;
create policy "Admins read session_read_summary"
  on public.session_read_summary for select
  using (public.is_admin());

-- 2. Immutable Raw Audit Trail (Append-Only for Super Admin ONLY)
create table if not exists public.system_audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  event_type text not null check (event_type in (
    'LOGIN_SUCCESS', 'LOGIN_FAILED', 'SESSION_OPENED',
    'SESSION_RESUMED_NEW_DAY', 'SESSION_HIDDEN', 'SESSION_CLOSED'
  )),
  session_id text,
  ip_address text default '',
  user_agent text default '',
  metadata jsonb default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_system_audit_logs_created_at
  on public.system_audit_logs (created_at desc);

grant select on public.system_audit_logs to authenticated;
alter table public.system_audit_logs enable row level security;

drop policy if exists "Super admin read system_audit_logs" on public.system_audit_logs;
create policy "Super admin read system_audit_logs"
  on public.system_audit_logs for select
  using (public.is_super_admin());

-- 3. RPC: track_session_ping (atomic upsert + lifecycle audit)
create or replace function public.track_session_ping(
  p_user_id uuid,
  p_session_id text,
  p_event_type text default 'HEARTBEAT',
  p_active_seconds_delta int default 0,
  p_client_date date default null,
  p_user_agent text default '',
  p_metadata jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_date date := coalesce(p_client_date, (now() at time zone 'Africa/Cairo')::date);
  v_delta int := greatest(0, least(coalesce(p_active_seconds_delta, 0), 300));
begin
  if p_user_id is not null and trim(coalesce(p_session_id, '')) <> '' then
    insert into public.session_read_summary (
      user_id, session_id, read_date, has_read, total_active_seconds, first_opened_at, last_active_at
    )
    values (
      p_user_id, p_session_id, v_date, true, v_delta, now(), now()
    )
    on conflict (user_id, session_id, read_date) do update
      set has_read = true,
          total_active_seconds = public.session_read_summary.total_active_seconds + v_delta,
          last_active_at = now();
  end if;

  if p_event_type in ('LOGIN_SUCCESS', 'LOGIN_FAILED', 'SESSION_OPENED', 'SESSION_RESUMED_NEW_DAY', 'SESSION_HIDDEN', 'SESSION_CLOSED') then
    insert into public.system_audit_logs (user_id, event_type, session_id, user_agent, metadata)
    values (p_user_id, p_event_type, p_session_id, coalesce(p_user_agent, ''), coalesce(p_metadata, '{}'::jsonb));
  end if;
end;
$$;

grant execute on function public.track_session_ping(uuid, text, text, int, date, text, jsonb) to anon, authenticated;

-- 4. RPC: admin_get_reading_status (Regular Admin & Super Admin)
create or replace function public.admin_get_reading_status(
  p_session_id text,
  p_date date default (now() at time zone 'Africa/Cairo')::date
)
returns table (
  user_id uuid,
  full_name text,
  phone text,
  avatar_url text,
  has_read boolean,
  total_active_seconds int,
  first_opened_at timestamptz,
  last_active_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  return query
    select
      p.id as user_id,
      coalesce(p.full_name, p.email, 'Member') as full_name,
      coalesce(p.phone, '') as phone,
      coalesce(p.avatar_url, '') as avatar_url,
      coalesce(s.has_read, false) as has_read,
      coalesce(s.total_active_seconds, 0) as total_active_seconds,
      s.first_opened_at,
      s.last_active_at
    from public.profiles p
    left join public.session_read_summary s
      on s.user_id = p.id
      and s.session_id = p_session_id
      and s.read_date = p_date
    where coalesce(p.approval_status, 'approved') = 'approved'
    order by coalesce(s.has_read, false) desc, s.total_active_seconds desc nulls last, p.full_name asc;
end;
$$;

grant execute on function public.admin_get_reading_status(text, date) to authenticated;

-- 5. RPC: super_admin_get_audit_logs (Super Admin ONLY)
create or replace function public.super_admin_get_audit_logs(
  p_event_type text default null,
  p_session_id text default null,
  p_limit int default 50,
  p_offset int default 0
)
returns table (
  id uuid,
  user_id uuid,
  full_name text,
  event_type text,
  session_id text,
  user_agent text,
  metadata jsonb,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_super_admin() then
    raise exception '403 Forbidden: Super Admin only';
  end if;

  return query
    select
      l.id,
      l.user_id,
      coalesce(p.full_name, 'Anonymous') as full_name,
      l.event_type,
      l.session_id,
      l.user_agent,
      l.metadata,
      l.created_at
    from public.system_audit_logs l
    left join public.profiles p on p.id = l.user_id
    where (p_event_type is null or l.event_type = p_event_type)
      and (p_session_id is null or l.session_id = p_session_id)
    order by l.created_at desc
    limit p_limit offset p_offset;
end;
$$;

grant execute on function public.super_admin_get_audit_logs(text, text, int, int) to authenticated;
