-- 008: Daily Assigned Chapter + Complete Admin RLS & Grants
-- Safe to re-run (idempotent)

grant usage on schema public to anon, authenticated;

-- 1. Daily Assigned Chapter columns on app_settings
alter table public.app_settings
  add column if not exists assigned_book_id text references public.bible_books(id) on delete set null,
  add column if not exists assigned_chapter_number int default 1,
  add column if not exists assigned_note text default '',
  add column if not exists assigned_date date default (now() at time zone 'Africa/Cairo')::date;

-- 2. Explicit GRANTs for authenticated & anon
grant select on public.bible_books, public.bible_verses, public.bible_tafsir, public.bible_characters, public.app_settings to anon, authenticated;
grant select, insert, update, delete on public.user_streaks, public.coaching_paths, public.notifications to authenticated;
grant select, insert, update, delete on public.marathon_seasons, public.marathon_stages, public.marathon_progress to authenticated;

-- 3. Ensure is_admin() has full access on coaching_paths, user_streaks, notifications
drop policy if exists "Admins manage coaching_paths" on public.coaching_paths;
create policy "Admins manage coaching_paths"
  on public.coaching_paths for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage notifications" on public.notifications;
create policy "Admins manage notifications"
  on public.notifications for all using (public.is_admin()) with check (public.is_admin());
