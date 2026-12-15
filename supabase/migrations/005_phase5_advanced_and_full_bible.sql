-- Phase 5: Advanced Features + Full Bible Database Schema
-- Safe to re-run (idempotent)

grant usage on schema public to anon, authenticated;

-- 1. Update bible_books & bible_verses for full Bible import
alter table public.bible_books
  add column if not exists slug text,
  add column if not exists is_deuterocanonical boolean not null default false,
  add column if not exists tafsir_url text;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'bible_books_slug_key'
  ) then
    alter table public.bible_books add constraint bible_books_slug_key unique (slug);
  end if;
end $$;

create index if not exists idx_bible_books_order on public.bible_books (book_order);
create index if not exists idx_bible_verses_lookup on public.bible_verses (book_id, chapter, verse_number);

-- 2. Marathon Seasons, Stages & Progress
create table if not exists public.marathon_seasons (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text not null,
  description_ar text default '',
  description_en text default '',
  start_date date not null,
  end_date date not null,
  is_active boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.marathon_stages (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.marathon_seasons(id) on delete cascade,
  stage_order int not null default 1,
  title_ar text not null,
  title_en text not null,
  challenge_type text not null default 'daily' check (challenge_type in ('daily', 'weekly', 'milestone')),
  book_id text references public.bible_books(id) on delete set null,
  chapter int,
  points_reward int not null default 20,
  is_unlocked boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.marathon_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  season_id uuid not null references public.marathon_seasons(id) on delete cascade,
  stage_id uuid not null references public.marathon_stages(id) on delete cascade,
  score int not null default 0,
  completed_at timestamptz not null default now(),
  unique (user_id, stage_id)
);

-- 3. Rewards & Redemption Requests
create table if not exists public.rewards (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text not null,
  description_ar text default '',
  description_en text default '',
  cost_points int not null check (cost_points > 0),
  wallet_type text not null default 'game_points' check (wallet_type in ('game_points', 'spiritual_points')),
  stock int not null default 10,
  image_url text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.redemption_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reward_id uuid not null references public.rewards(id) on delete cascade,
  points_spent int not null,
  wallet_type text not null check (wallet_type in ('game_points', 'spiritual_points')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text default '',
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

-- 4. User Streaks (with Streak Freeze) & Coaching Paths
create table if not exists public.user_streaks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  freeze_count int not null default 1,
  last_activity_date date,
  updated_at timestamptz not null default now()
);

create table if not exists public.coaching_paths (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text not null,
  description_ar text default '',
  description_en text default '',
  category text not null default 'spiritual',
  total_steps int not null default 5,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  title_ar text not null,
  title_en text not null,
  body_ar text default '',
  body_en text default '',
  link text default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_marathon_stages_season on public.marathon_stages (season_id, stage_order);
create index if not exists idx_marathon_progress_user on public.marathon_progress (user_id, season_id);
create index if not exists idx_redemption_requests_user on public.redemption_requests (user_id, status);
create index if not exists idx_notifications_user on public.notifications (user_id, is_read, created_at desc);

-- Grants
grant select on public.marathon_seasons, public.marathon_stages, public.rewards, public.coaching_paths to anon, authenticated;
grant insert, update, delete on public.marathon_seasons, public.marathon_stages, public.rewards, public.coaching_paths to authenticated;
grant select, insert, update, delete on public.marathon_progress, public.redemption_requests, public.user_streaks, public.notifications to authenticated;

-- Enable RLS
alter table public.marathon_seasons enable row level security;
alter table public.marathon_stages enable row level security;
alter table public.marathon_progress enable row level security;
alter table public.rewards enable row level security;
alter table public.redemption_requests enable row level security;
alter table public.user_streaks enable row level security;
alter table public.coaching_paths enable row level security;
alter table public.notifications enable row level security;

-- RLS Policies
drop policy if exists "Public read marathon_seasons" on public.marathon_seasons;
create policy "Public read marathon_seasons" on public.marathon_seasons for select using (true);
drop policy if exists "Admins manage marathon_seasons" on public.marathon_seasons;
create policy "Admins manage marathon_seasons" on public.marathon_seasons for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read marathon_stages" on public.marathon_stages;
create policy "Public read marathon_stages" on public.marathon_stages for select using (true);
drop policy if exists "Admins manage marathon_stages" on public.marathon_stages;
create policy "Admins manage marathon_stages" on public.marathon_stages for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own or all marathon_progress" on public.marathon_progress;
create policy "Users read own or all marathon_progress" on public.marathon_progress for select using (true);
drop policy if exists "Users insert own marathon_progress" on public.marathon_progress;
create policy "Users insert own marathon_progress" on public.marathon_progress for insert with check (auth.uid() = user_id);
drop policy if exists "Admins manage marathon_progress" on public.marathon_progress;
create policy "Admins manage marathon_progress" on public.marathon_progress for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read rewards" on public.rewards;
create policy "Public read rewards" on public.rewards for select using (true);
drop policy if exists "Admins manage rewards" on public.rewards;
create policy "Admins manage rewards" on public.rewards for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own redemption_requests" on public.redemption_requests;
create policy "Users read own redemption_requests" on public.redemption_requests for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "Users insert own redemption_requests" on public.redemption_requests;
create policy "Users insert own redemption_requests" on public.redemption_requests for insert with check (auth.uid() = user_id);
drop policy if exists "Admins update redemption_requests" on public.redemption_requests;
create policy "Admins update redemption_requests" on public.redemption_requests for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users manage own user_streaks" on public.user_streaks;
create policy "Users manage own user_streaks" on public.user_streaks for all using (auth.uid() = user_id or public.is_admin()) with check (auth.uid() = user_id or public.is_admin());

drop policy if exists "Public read coaching_paths" on public.coaching_paths;
create policy "Public read coaching_paths" on public.coaching_paths for select using (true);
drop policy if exists "Admins manage coaching_paths" on public.coaching_paths;
create policy "Admins manage coaching_paths" on public.coaching_paths for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Users read own or global notifications" on public.notifications;
create policy "Users read own or global notifications" on public.notifications for select using (user_id is null or auth.uid() = user_id or public.is_admin());
drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications" on public.notifications for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Admins manage notifications" on public.notifications;
create policy "Admins manage notifications" on public.notifications for all using (public.is_admin()) with check (public.is_admin());

-- Secure RPC for Reward Redemption
create or replace function public.redeem_reward(p_reward_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_reward record;
  v_balance int;
  v_req_id uuid;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_reward from public.rewards where id = p_reward_id and is_active = true for update;
  if not found then
    raise exception 'Reward not found or inactive';
  end if;
  if v_reward.stock <= 0 then
    raise exception 'Reward out of stock';
  end if;

  if v_reward.wallet_type = 'game_points' then
    select game_points into v_balance from public.point_wallets where user_id = v_user_id for update;
  else
    select spiritual_points into v_balance from public.point_wallets where user_id = v_user_id for update;
  end if;

  if coalesce(v_balance, 0) < v_reward.cost_points then
    raise exception 'Insufficient points';
  end if;

  if v_reward.wallet_type = 'game_points' then
    update public.point_wallets set game_points = game_points - v_reward.cost_points, updated_at = now() where user_id = v_user_id;
  else
    update public.point_wallets set spiritual_points = spiritual_points - v_reward.cost_points, updated_at = now() where user_id = v_user_id;
  end if;

  update public.rewards set stock = stock - 1 where id = p_reward_id;

  insert into public.point_transactions (user_id, wallet_type, amount, reason, created_by)
  values (v_user_id, v_reward.wallet_type, -v_reward.cost_points, 'Reward redemption: ' || v_reward.title_en, v_user_id);

  insert into public.redemption_requests (user_id, reward_id, points_spent, wallet_type, status)
  values (v_user_id, p_reward_id, v_reward.cost_points, v_reward.wallet_type, 'pending')
  returning id into v_req_id;

  return v_req_id;
end;
$$;

grant execute on function public.redeem_reward(uuid) to authenticated;
