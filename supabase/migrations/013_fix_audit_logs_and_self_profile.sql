-- 013: Fix audit_logs + Self Profile & Password Editing
-- Safe to re-run (idempotent)

create extension if not exists pgcrypto;
grant usage on schema public to anon, authenticated;

-- 1. Ensure audit_logs RLS allows is_admin() to read
grant select, insert on public.audit_logs to authenticated;
alter table public.audit_logs enable row level security;

drop policy if exists "Admins read audit_logs" on public.audit_logs;
create policy "Admins read audit_logs"
  on public.audit_logs for select
  using (public.is_admin());

-- 2. Secure SECURITY DEFINER function to log audit events
create or replace function public.log_audit_event(
  p_actor_id uuid default null,
  p_action text default '',
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if trim(coalesce(p_action, '')) = '' then
    return;
  end if;
  insert into public.audit_logs (actor_id, action, details)
  values (coalesce(p_actor_id, auth.uid()), p_action, coalesce(p_details, '{}'::jsonb));
end;
$$;

grant execute on function public.log_audit_event(uuid, text, jsonb) to anon, authenticated;

-- 3. Self-service member profile update
create or replace function public.update_member_profile(
  p_member_id uuid,
  p_full_name text,
  p_phone text,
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
  v_prof record;
begin
  if v_name = '' or v_phone = '' then
    raise exception 'Full name and phone are required';
  end if;

  if exists (select 1 from public.profiles where phone = v_phone and id <> p_member_id) then
    raise exception 'Phone number already used by another member';
  end if;

  update public.profiles
  set full_name = v_name,
      phone = v_phone,
      avatar_url = case when v_avatar <> '' then v_avatar else avatar_url end,
      updated_at = now()
  where id = p_member_id
  returning * into v_prof;

  if not found then
    raise exception 'Member not found';
  end if;

  perform public.log_audit_event(p_member_id, 'PROFILE_UPDATED', jsonb_build_object('full_name', v_name));

  return jsonb_build_object(
    'id', v_prof.id,
    'phone', v_prof.phone,
    'full_name', v_prof.full_name,
    'avatar_url', coalesce(v_prof.avatar_url, ''),
    'approval_status', coalesce(v_prof.approval_status, 'pending')
  );
end;
$$;

grant execute on function public.update_member_profile(uuid, text, text, text) to anon, authenticated;

-- 4. Self-service member password change
create or replace function public.change_member_password(
  p_member_id uuid,
  p_current_password text,
  p_new_password text
)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_cred record;
begin
  if length(trim(coalesce(p_new_password, ''))) < 6 then
    raise exception 'New password must be at least 6 characters';
  end if;

  select * into v_cred from public.member_credentials where member_id = p_member_id limit 1;
  if not found then
    raise exception 'Credentials not found';
  end if;

  if v_cred.password_hash <> crypt(coalesce(p_current_password, ''), v_cred.password_hash) then
    raise exception 'Current password is incorrect';
  end if;

  update public.member_credentials
  set password_hash = crypt(trim(p_new_password), gen_salt('bf'::text)),
      updated_at = now()
  where member_id = p_member_id;

  perform public.log_audit_event(p_member_id, 'PASSWORD_CHANGED', '{}'::jsonb);
end;
$$;

grant execute on function public.change_member_password(uuid, text, text) to anon, authenticated;
