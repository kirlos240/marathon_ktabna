-- 015: Fix Admin auth_user_id linking, is_admin() / is_super_admin(), and user_roles RLS
-- Safe to re-run (idempotent)

grant usage on schema public to anon, authenticated;
grant select on public.user_roles to authenticated;

-- 1. Backfill profiles.auth_user_id by matching email
update public.profiles p
set auth_user_id = u.id,
    approval_status = 'approved',
    updated_at = now()
from auth.users u
where p.auth_user_id is null
  and p.email is not null
  and lower(trim(p.email)) = lower(trim(u.email));

-- 2. Unified is_admin() & is_super_admin() (checks auth.uid() OR linked profiles.id)
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.role in ('admin', 'super_admin')
      and (
        ur.user_id = auth.uid()
        or ur.user_id in (select id from public.profiles where auth_user_id = auth.uid())
      )
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.role = 'super_admin'
      and (
        ur.user_id = auth.uid()
        or ur.user_id in (select id from public.profiles where auth_user_id = auth.uid())
      )
  );
$$;

-- 4. Allow authenticated users to read their own role
drop policy if exists "Users read own role" on public.user_roles;
create policy "Users read own role"
  on public.user_roles for select
  to authenticated
  using (
    user_id = auth.uid()
    or user_id in (select id from public.profiles where auth_user_id = auth.uid())
    or public.is_admin()
  );
