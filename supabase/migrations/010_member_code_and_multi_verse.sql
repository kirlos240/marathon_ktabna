-- 010: Secret Member Access Code + Password (Admin-only visibility) & Multi-Verse Assigned Reading
-- Safe to re-run (idempotent)

create extension if not exists pgcrypto;
grant usage on schema public to anon, authenticated;

-- 1. Separate table for member credentials (ONLY admins can read via RLS)
create table if not exists public.member_credentials (
  member_id uuid primary key references public.profiles(id) on delete cascade,
  access_code text not null unique,
  password_hash text not null,
  updated_at timestamptz not null default now()
);

grant select, insert, update, delete on public.member_credentials to authenticated;
alter table public.member_credentials enable row level security;

drop policy if exists "Only admins read member_credentials" on public.member_credentials;
create policy "Only admins read member_credentials"
  on public.member_credentials for all
  using (public.is_admin())
  with check (public.is_admin());

-- Helper to generate random non-sequential BSF-XXXXXX code
create or replace function public.generate_bsf_code()
returns text
language plpgsql
as $$
declare
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  i int;
begin
  loop
    v_code := 'BSF-';
    for i in 1..6 loop
      v_code := v_code || substr(v_chars, floor(random() * length(v_chars) + 1)::int, 1);
    end loop;
    exit when not exists (select 1 from public.member_credentials where access_code = v_code);
  end loop;
  return v_code;
end;
$$;

-- 2. Update login_or_register_member to accept optional p_password and store secret code
create or replace function public.login_or_register_member(
  p_phone text,
  p_full_name text,
  p_avatar_url text default '',
  p_password text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_phone text := regexp_replace(trim(coalesce(p_phone, '')), '[^0-9+]', '', 'g');
  v_name text := trim(coalesce(p_full_name, ''));
  v_avatar text := trim(coalesce(p_avatar_url, ''));
  v_pass text := trim(coalesce(p_password, ''));
  v_member record;
  v_new_id uuid;
  v_code text;
begin
  if v_phone = '' then
    raise exception 'Phone number is required';
  end if;

  select * into v_member from public.profiles where phone = v_phone limit 1;
  if found then
    return jsonb_build_object(
      'id', v_member.id,
      'phone', v_member.phone,
      'full_name', v_member.full_name,
      'avatar_url', coalesce(v_member.avatar_url, ''),
      'approval_status', coalesce(v_member.approval_status, 'pending')
    );
  end if;

  if v_name = '' then
    raise exception 'Full name is required for new members';
  end if;
  if v_avatar = '' then
    raise exception 'Profile photo is required for new members';
  end if;

  v_new_id := gen_random_uuid();
  insert into public.profiles (id, phone, full_name, avatar_url, approval_status)
  values (v_new_id, v_phone, v_name, v_avatar, 'pending');

  insert into public.point_wallets (user_id, game_points, spiritual_points)
  values (v_new_id, 0, 0)
  on conflict (user_id) do nothing;

  v_code := public.generate_bsf_code();
  insert into public.member_credentials (member_id, access_code, password_hash)
  values (v_new_id, v_code, crypt(coalesce(nullif(v_pass, ''), v_phone), gen_salt('bf')));

  return jsonb_build_object(
    'id', v_new_id,
    'phone', v_phone,
    'full_name', v_name,
    'avatar_url', v_avatar,
    'approval_status', 'pending'
  );
end;
$$;

grant execute on function public.login_or_register_member(text, text, text, text) to anon, authenticated;

-- 3. Secure RPC: login_member_by_code (returns member profile WITHOUT code or password)
create or replace function public.login_member_by_code(
  p_code text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_cred record;
  v_member record;
begin
  select * into v_cred
  from public.member_credentials
  where upper(access_code) = upper(trim(coalesce(p_code, '')))
  limit 1;

  if not found or v_cred.password_hash <> crypt(coalesce(p_password, ''), v_cred.password_hash) then
    raise exception 'Invalid access code or password';
  end if;

  select * into v_member from public.profiles where id = v_cred.member_id limit 1;
  if not found then
    raise exception 'Member not found';
  end if;

  return jsonb_build_object(
    'id', v_member.id,
    'phone', v_member.phone,
    'full_name', v_member.full_name,
    'avatar_url', coalesce(v_member.avatar_url, ''),
    'approval_status', coalesce(v_member.approval_status, 'pending')
  );
end;
$$;

grant execute on function public.login_member_by_code(text, text) to anon, authenticated;

-- 4. Admin-only RPCs for viewing & resetting member credentials
create or replace function public.admin_get_member_codes()
returns table (member_id uuid, access_code text, updated_at timestamptz)
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;
  return query
    select mc.member_id, mc.access_code, mc.updated_at
    from public.member_credentials mc;
end;
$$;

grant execute on function public.admin_get_member_codes() to authenticated;

create or replace function public.admin_reset_member_credentials(
  p_member_id uuid,
  p_new_password text default ''
)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_code text;
begin
  if not public.is_admin() then
    raise exception 'Unauthorized';
  end if;
  v_code := public.generate_bsf_code();
  insert into public.member_credentials (member_id, access_code, password_hash, updated_at)
  values (
    p_member_id,
    v_code,
    crypt(coalesce(nullif(trim(p_new_password), ''), v_code), gen_salt('bf')),
    now()
  )
  on conflict (member_id) do update
    set access_code = excluded.access_code,
        password_hash = case
          when trim(coalesce(p_new_password, '')) <> '' then excluded.password_hash
          else public.member_credentials.password_hash
        end,
        updated_at = now();
  return v_code;
end;
$$;

grant execute on function public.admin_reset_member_credentials(uuid, text) to authenticated;

-- 5. Multi-verse range support on app_settings for daily assigned reading
alter table public.app_settings
  add column if not exists assigned_verse_from int,
  add column if not exists assigned_verse_to int;
