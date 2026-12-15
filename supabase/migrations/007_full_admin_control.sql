-- 007: Full Admin Control & Site Settings
-- Safe to re-run (idempotent)

grant usage on schema public to anon, authenticated;

-- Extend app_settings for full site control
alter table public.app_settings
  add column if not exists site_name_ar text not null default 'عيلة درس الكتاب',
  add column if not exists site_name_en text not null default 'Bible Study Family',
  add column if not exists banner_text_ar text not null default '',
  add column if not exists banner_text_en text not null default '',
  add column if not exists banner_enabled boolean not null default false,
  add column if not exists enable_games boolean not null default true,
  add column if not exists enable_chat boolean not null default true,
  add column if not exists enable_marathon boolean not null default true,
  add column if not exists enable_rewards boolean not null default true;

-- Ensure explicit GRANTs for authenticated on all core tables
grant select, insert, update, delete on public.profiles, public.user_roles, public.teams, public.team_members, public.app_settings, public.audit_logs to authenticated;
grant select, insert, update, delete on public.devotionals, public.prayers, public.lessons, public.lesson_questions, public.resources, public.bible_tafsir to authenticated;
grant select, insert, update, delete on public.point_wallets, public.point_transactions, public.game_questions, public.positive_cards, public.chat_rooms, public.messages, public.message_reports to authenticated;
grant select, insert, update, delete on public.attendance_sessions, public.attendance_records, public.follow_up_tasks, public.events, public.event_registrations, public.event_photos, public.admin_tasks, public.admin_notes to authenticated;
grant select, insert, update, delete on public.marathon_seasons, public.marathon_stages, public.marathon_progress, public.rewards, public.redemption_requests, public.notifications to authenticated;

-- Ensure admins can manage app_settings
drop policy if exists "Admins manage app_settings" on public.app_settings;
create policy "Admins manage app_settings"
  on public.app_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- Ensure admins can read audit_logs
drop policy if exists "Admins read audit_logs" on public.audit_logs;
create policy "Admins read audit_logs"
  on public.audit_logs for select
  using (public.is_admin());
