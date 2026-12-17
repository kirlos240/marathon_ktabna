-- 009: Member Phone Auth (No Email/Password), Mandatory Avatar Storage, and Admin Approval
-- Safe to re-run (idempotent)

grant usage on schema public to anon, authenticated;

-- 1. Update profiles table for phone-based members & admin-only auth_user_id
alter table public.profiles
  add column if not exists auth_user_id uuid references auth.users(id) on delete set null,
  add column if not exists approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected')),
  add column if not exists avatar_url text default '';

-- Drop strict FK from profiles.id -> auth.users(id) if it exists so members can exist without auth.users
do $$
declare
  fk_name text;
begin
  select conname into fk_name
  from pg_constraint
  where conrelid = 'public.profiles'::regclass
    and contype = 'f'
    and confrelid = 'auth.users'::regclass
    and array_to_string(conkey, ',') = (
      select attnum::text from pg_attribute where attrelid = 'public.profiles'::regclass and attname = 'id'
    );
  if fk_name is not null then
    execute format('alter table public.profiles drop constraint %I', fk_name);
  end if;
end $$;

-- Ensure profiles.id has default gen_random_uuid()
alter table public.profiles alter column id set default gen_random_uuid();

-- Make phone nullable for legacy/admin rows, then unique where not null
alter table public.profiles alter column phone drop not null;
update public.profiles set phone = null where trim(coalesce(phone, '')) = '';
create unique index if not exists idx_profiles_phone_unique on public.profiles (phone) where phone is not null;

-- 2. Storage bucket 'avatars' (public)
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read avatars" on storage.objects;
create policy "Public read avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Anon and auth upload avatars" on storage.objects;
create policy "Anon and auth upload avatars"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'avatars');

drop policy if exists "Anon and auth update avatars" on storage.objects;
create policy "Anon and auth update avatars"
  on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'avatars')
  with check (bucket_id = 'avatars');

-- 3. RPC: login_or_register_member
create or replace function public.login_or_register_member(
  p_phone text,
  p_full_name text,
  p_avatar_url text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := regexp_replace(trim(coalesce(p_phone, '')), '[^0-9+]', '', 'g');
  v_name text := trim(coalesce(p_full_name, ''));
  v_avatar text := trim(coalesce(p_avatar_url, ''));
  v_member record;
  v_new_id uuid;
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

  return jsonb_build_object(
    'id', v_new_id,
    'phone', v_phone,
    'full_name', v_name,
    'avatar_url', v_avatar,
    'approval_status', 'pending'
  );
end;
$$;

grant execute on function public.login_or_register_member(text, text, text) to anon, authenticated;

-- 4. Admin-only approval & management policies
drop policy if exists "Admins manage profiles" on public.profiles;
create policy "Admins manage profiles"
  on public.profiles for all
  using (public.is_admin())
  with check (public.is_admin());
