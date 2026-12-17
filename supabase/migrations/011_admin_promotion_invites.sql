-- 011: One-Time Admin Promotion Invites
-- Safe to re-run (idempotent)

create extension if not exists pgcrypto;
grant usage on schema public to anon, authenticated;

create table if not exists public.admin_invites (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  token_hash text not null unique,
  invited_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '48 hours'),
  used_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.admin_invites to authenticated;
alter table public.admin_invites enable row level security;

drop policy if exists "Only admins manage admin_invites" on public.admin_invites;
create policy "Only admins manage admin_invites"
  on public.admin_invites for all
  using (public.is_admin())
  with check (public.is_admin());

-- 1. Create one-time promotion invite (admin only)
create or replace function public.admin_create_promotion_invite(p_member_id uuid)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_token text;
  v_hash text;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;

  v_token := encode(gen_random_bytes(24), 'hex');
  v_hash := encode(digest(v_token, 'sha256'), 'hex');

  insert into public.admin_invites (member_id, token_hash, invited_by, expires_at, status)
  values (p_member_id, v_hash, auth.uid(), now() + interval '48 hours', 'pending');

  return v_token;
end;
$$;

grant execute on function public.admin_create_promotion_invite(uuid) to authenticated;

-- 2. Verify invite token (public/anon for setup page)
create or replace function public.verify_admin_invite(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text := encode(digest(trim(coalesce(p_token, '')), 'sha256'), 'hex');
  v_inv record;
  v_prof record;
begin
  select * into v_inv
  from public.admin_invites
  where token_hash = v_hash
  limit 1;

  if not found then
    raise exception 'Invalid invite token';
  end if;
  if v_inv.status <> 'pending' or v_inv.used_at is not null then
    raise exception 'Invite already used or revoked';
  end if;
  if v_inv.expires_at < now() then
    update public.admin_invites set status = 'expired' where id = v_inv.id;
    raise exception 'Invite expired';
  end if;

  select id, full_name, phone, avatar_url into v_prof
  from public.profiles
  where id = v_inv.member_id
  limit 1;

  return jsonb_build_object(
    'member_id', v_prof.id,
    'full_name', coalesce(v_prof.full_name, ''),
    'phone', coalesce(v_prof.phone, ''),
    'avatar_url', coalesce(v_prof.avatar_url, '')
  );
end;
$$;

grant execute on function public.verify_admin_invite(text) to anon, authenticated;

-- 3. Complete invite after supabase.auth.signUp
create or replace function public.complete_admin_invite(p_token text, p_email text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_hash text := encode(digest(trim(coalesce(p_token, '')), 'sha256'), 'hex');
  v_inv record;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_inv
  from public.admin_invites
  where token_hash = v_hash and status = 'pending' and used_at is null and expires_at >= now()
  for update;

  if not found then
    raise exception 'Invalid or expired invite';
  end if;

  update public.profiles
  set auth_user_id = v_uid,
      email = trim(p_email),
      approval_status = 'approved',
      updated_at = now()
  where id = v_inv.member_id;

  insert into public.user_roles (user_id, role)
  values (v_uid, 'admin')
  on conflict (user_id) do update set role = 'admin';

  update public.admin_invites
  set status = 'accepted', used_at = now()
  where id = v_inv.id;
end;
$$;

grant execute on function public.complete_admin_invite(text, text) to authenticated;
