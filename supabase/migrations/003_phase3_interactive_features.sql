-- ============================================================================
-- عيلة درس الكتاب (Bible Study Family) — Phase 3 Interactive Features Migration
-- File: supabase/migrations/003_phase3_interactive_features.sql
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- 1. Dual Point Wallets & Immutable Transactions
create table if not exists public.point_wallets (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  game_points integer not null default 0,
  spiritual_points integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.point_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  wallet_type text not null check (wallet_type in ('game', 'spiritual')),
  amount integer not null,
  reason text not null default '',
  actor_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 2. Games, Questions, Attempts & Positive Cards
create table if not exists public.games (
  id text primary key,
  slug text not null unique,
  title_ar text not null,
  title_en text not null,
  description_ar text not null default '',
  description_en text not null default '',
  reward_points integer not null default 20,
  is_active boolean not null default true
);

create table if not exists public.game_questions (
  id uuid primary key default gen_random_uuid(),
  game_id text not null references public.games(id) on delete cascade,
  prompt_ar text not null,
  prompt_en text not null,
  data jsonb not null default '{}'::jsonb,
  is_daily boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.game_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id text not null references public.games(id) on delete cascade,
  mode text not null default 'free' check (mode in ('daily', 'free')),
  score integer not null default 0,
  points_awarded integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.positive_cards (
  id uuid primary key default gen_random_uuid(),
  card_type text not null check (card_type in ('positive', 'riddle', 'character', 'real_life_task')),
  title_ar text not null,
  title_en text not null,
  content_ar text not null,
  content_en text not null,
  answer_hint text not null default '',
  reward_points integer not null default 15,
  created_at timestamptz not null default now()
);

-- 3. Community Chat, Rooms, Attachments & Moderation
create table if not exists public.chat_rooms (
  id text primary key,
  room_type text not null check (room_type in ('general', 'team', 'private_admin', 'admin_only')),
  team_id text references public.teams(id) on delete cascade,
  name_ar text not null,
  name_en text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_members (
  id uuid primary key default gen_random_uuid(),
  room_id text not null references public.chat_rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  unique (room_id, user_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id text not null references public.chat_rooms(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null default '',
  message_type text not null default 'text' check (message_type in ('text', 'image', 'file', 'voice')),
  body text not null default '',
  media_url text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.message_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null default '',
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_point_tx_user on public.point_transactions(user_id, created_at desc);
create index if not exists idx_game_attempts_user on public.game_attempts(user_id, created_at desc);
create index if not exists idx_messages_room on public.messages(room_id, created_at asc);

-- 4. Secure Points RPC (SECURITY DEFINER)
create or replace function public.award_points(
  p_user_id uuid,
  p_wallet_type text,
  p_amount integer,
  p_reason text default ''
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    raise exception 'Authentication required';
  end if;

  if v_actor <> p_user_id and not public.is_admin() then
    raise exception 'Unauthorized point adjustment';
  end if;

  if p_wallet_type not in ('game', 'spiritual') then
    raise exception 'Invalid wallet_type';
  end if;

  insert into public.point_wallets (user_id, game_points, spiritual_points)
  values (p_user_id, 0, 0)
  on conflict (user_id) do nothing;

  if p_wallet_type = 'game' then
    update public.point_wallets
      set game_points = greatest(0, game_points + p_amount),
          updated_at = now()
      where user_id = p_user_id;
  else
    update public.point_wallets
      set spiritual_points = greatest(0, spiritual_points + p_amount),
          updated_at = now()
      where user_id = p_user_id;
  end if;

  insert into public.point_transactions (user_id, wallet_type, amount, reason, actor_id)
  values (p_user_id, p_wallet_type, p_amount, coalesce(p_reason, ''), v_actor);

  if v_actor <> p_user_id then
    insert into public.audit_logs (actor_id, action, target_table, target_id, details)
    values (
      v_actor,
      'manual_point_adjustment',
      'point_wallets',
      p_user_id::text,
      jsonb_build_object('wallet_type', p_wallet_type, 'amount', p_amount, 'reason', p_reason)
    );
  end if;
end;
$$;

grant execute on function public.award_points(uuid, text, integer, text) to authenticated;

-- 5. Enable RLS & Explicit GRANTs
alter table public.point_wallets enable row level security;
alter table public.point_transactions enable row level security;
alter table public.games enable row level security;
alter table public.game_questions enable row level security;
alter table public.game_attempts enable row level security;
alter table public.positive_cards enable row level security;
alter table public.chat_rooms enable row level security;
alter table public.chat_members enable row level security;
alter table public.messages enable row level security;
alter table public.message_reports enable row level security;

grant select on public.games, public.game_questions, public.positive_cards, public.point_wallets to anon;
grant select, insert, update, delete on public.point_wallets, public.point_transactions, public.games, public.game_questions, public.game_attempts, public.positive_cards, public.chat_rooms, public.chat_members, public.messages, public.message_reports to authenticated;

-- Policies
drop policy if exists "Read point_wallets" on public.point_wallets;
create policy "Read point_wallets" on public.point_wallets for select using (true);

drop policy if exists "Read own point_transactions or admin" on public.point_transactions;
create policy "Read own point_transactions or admin" on public.point_transactions for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Public read games" on public.games;
create policy "Public read games" on public.games for select using (true);
drop policy if exists "Admin manage games" on public.games;
create policy "Admin manage games" on public.games for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read game_questions" on public.game_questions;
create policy "Public read game_questions" on public.game_questions for select using (true);
drop policy if exists "Admin manage game_questions" on public.game_questions;
create policy "Admin manage game_questions" on public.game_questions for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users insert own game_attempts" on public.game_attempts;
create policy "Users insert own game_attempts" on public.game_attempts for insert with check (auth.uid() = user_id);
drop policy if exists "Read own game_attempts or admin" on public.game_attempts;
create policy "Read own game_attempts or admin" on public.game_attempts for select using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Public read positive_cards" on public.positive_cards;
create policy "Public read positive_cards" on public.positive_cards for select using (true);
drop policy if exists "Admin manage positive_cards" on public.positive_cards;
create policy "Admin manage positive_cards" on public.positive_cards for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Read chat_rooms" on public.chat_rooms;
create policy "Read chat_rooms" on public.chat_rooms for select using (room_type <> 'admin_only' or public.is_admin());
drop policy if exists "Admin manage chat_rooms" on public.chat_rooms;
create policy "Admin manage chat_rooms" on public.chat_rooms for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Manage own chat_members" on public.chat_members;
create policy "Manage own chat_members" on public.chat_members for all using (auth.uid() = user_id or public.is_admin()) with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Read messages" on public.messages;
create policy "Read messages" on public.messages for select using (
  exists (
    select 1 from public.chat_rooms r
    where r.id = room_id and (r.room_type <> 'admin_only' or public.is_admin())
  )
);
drop policy if exists "Send messages" on public.messages;
create policy "Send messages" on public.messages for insert with check (auth.uid() = sender_id);
drop policy if exists "Admin delete messages" on public.messages;
create policy "Admin delete messages" on public.messages for delete using (public.is_admin() or auth.uid() = sender_id);

drop policy if exists "Report messages" on public.message_reports;
create policy "Report messages" on public.message_reports for insert with check (auth.uid() = reporter_id);
drop policy if exists "Admin read/update reports" on public.message_reports;
create policy "Admin read/update reports" on public.message_reports for all using (public.is_admin()) with check (public.is_admin());

-- 6. Realtime Publication & Storage Bucket for Chat Media
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
end $$;

insert into storage.buckets (id, name, public)
values ('chat-media', 'chat-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read chat-media" on storage.objects;
create policy "Public read chat-media" on storage.objects for select using (bucket_id = 'chat-media');
drop policy if exists "Authenticated upload chat-media" on storage.objects;
create policy "Authenticated upload chat-media" on storage.objects for insert with check (bucket_id = 'chat-media' and auth.role() = 'authenticated');

-- 7. Seed Data (6 Games, Questions, Positive Cards, Default Chat Rooms)
insert into public.games (id, slug, title_ar, title_en, description_ar, description_en, reward_points) values
  ('wordle', 'scripture-wordle', 'كلمة من الكتاب (Wordle)', 'Scripture Wordle', 'خمّن الكلمة الكتابية في 5 محاولات.', 'Guess the biblical word in 5 tries.', 25),
  ('timeline', 'timeline-sort', 'ترتيب الأحداث الزمني', 'Timeline Sort', 'رتّب الأحداث الكتابية من الأقدم للأحدث.', 'Sort biblical events chronologically.', 25),
  ('speed-verse', 'speed-verse', 'سرعة الآية', 'Speed Verse', 'أكمل الآية بأسرع وقت ممكن.', 'Complete the verse as fast as you can.', 20),
  ('who-am-i', 'who-am-i', 'من أنا؟ (3 تلميحات)', 'Who Am I? – 3 Clues', 'اعرف الشخصية الكتابية من 3 تلميحات.', 'Identify the Bible character from 3 clues.', 25),
  ('memory', 'biblical-memory', 'ذاكرة الكتاب المقدس', 'Biblical Memory Match', 'طابق البطاقات الكتابية المتشابهة.', 'Match pairs of biblical symbols & names.', 20),
  ('arcade-boat', 'quick-arcade-boat', 'قارب النجاة السريع', 'Quick Arcade Boat', 'التقط الكلمات المضيئة وتجنب الصخور.', 'Catch light tokens and avoid rocks.', 20)
on conflict (id) do nothing;

insert into public.positive_cards (card_type, title_ar, title_en, content_ar, content_en, answer_hint, reward_points) values
  ('positive', 'بطاقة تشجيع اليوم', 'Today’s Encouragement', '«لا تَخَفْ لأَنِّي مَعَكَ» — الله يسند خطواتك اليوم.', '"Do not fear, for I am with you" — God upholds your steps today.', '', 10),
  ('riddle', 'فزورة كتابية', 'Bible Riddle', 'نبي عاش في بطن الحوت ثلاثة أيام ثم نادى في نينوى، فمن هو؟', 'Which prophet spent 3 days inside a great fish and preached in Nineveh?', 'يونان / Jonah', 15),
  ('real_life_task', 'مهمة إيجابية اليوم', 'Positive Real-Life Task', 'أرسل رسالة تشجيع لصديق أو افتقد شخصاً غاب عن الاجتماع.', 'Send an encouraging message to a friend or check on someone absent.', '', 20)
on conflict do nothing;

insert into public.chat_rooms (id, room_type, name_ar, name_en) values
  ('general', 'general', 'دردشة العيلة العامة', 'General Family Chat'),
  ('private_admin', 'private_admin', 'تواصل خاص مع الخدام', 'Private Member-to-Admin'),
  ('admin_only', 'admin_only', 'غرفة الخدام والأدمن فقط', 'Admins-Only Room')
on conflict (id) do nothing;
