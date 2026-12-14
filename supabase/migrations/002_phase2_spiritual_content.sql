-- ============================================================================
-- عيلة درس الكتاب (Bible Study Family) — Phase 2 Spiritual Content Migration
-- File: supabase/migrations/002_phase2_spiritual_content.sql
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- 1. Bible Reader & Characters
create table if not exists public.bible_books (
  id text primary key,
  testament text not null check (testament in ('OT', 'NT')),
  book_order integer not null,
  name_ar text not null,
  name_en text not null,
  chapters_count integer not null default 1
);

create table if not exists public.bible_verses (
  id uuid primary key default gen_random_uuid(),
  book_id text not null references public.bible_books(id) on delete cascade,
  chapter integer not null,
  verse_number integer not null,
  text_ar text not null,
  text_en text not null,
  unique (book_id, chapter, verse_number)
);

create table if not exists public.bible_highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id text not null references public.bible_books(id) on delete cascade,
  chapter integer not null,
  verse_number integer not null,
  color text not null default '#F2D56F',
  created_at timestamptz not null default now(),
  unique (user_id, book_id, chapter, verse_number)
);

create table if not exists public.bible_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id text not null references public.bible_books(id) on delete cascade,
  chapter integer not null,
  verse_number integer not null,
  note_text text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bible_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id text not null references public.bible_books(id) on delete cascade,
  chapter integer not null,
  verse_number integer not null,
  created_at timestamptz not null default now(),
  unique (user_id, book_id, chapter, verse_number)
);

create table if not exists public.bible_characters (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text not null,
  title_ar text not null default '',
  title_en text not null default '',
  story_ar text not null,
  story_en text not null,
  related_verses text not null default '',
  is_character_of_week boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Daily Devotionals, Journals & Prayer Wall
create table if not exists public.devotionals (
  id uuid primary key default gen_random_uuid(),
  devotion_date date not null unique default current_date,
  title_ar text not null,
  title_en text not null,
  verse_ref_ar text not null,
  verse_ref_en text not null,
  verse_text_ar text not null,
  verse_text_en text not null,
  content_ar text not null,
  content_en text not null,
  prayer_ar text not null default '',
  prayer_en text not null default '',
  reading_plan_ar text not null default '',
  reading_plan_en text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.daily_journals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  entry_date date not null default current_date,
  mood text not null default 'grateful',
  gratitude_text text not null default '',
  personal_goal text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entry_date)
);

create table if not exists public.prayers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  author_name text not null,
  is_anonymous boolean not null default false,
  request_text text not null,
  pray_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Lesson Preparation & Anonymous Questions
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'general',
  title_ar text not null,
  title_en text not null,
  summary_ar text not null default '',
  summary_en text not null default '',
  content_ar text not null,
  content_en text not null,
  bible_book_id text references public.bible_books(id) on delete set null,
  bible_chapter integer,
  bible_ref_label text not null default '',
  is_upcoming boolean not null default false,
  scheduled_date date,
  created_at timestamptz not null default now()
);

create table if not exists public.lesson_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  is_anonymous boolean not null default true,
  question_text text not null,
  admin_reply text,
  status text not null default 'open' check (status in ('open', 'answered')),
  created_at timestamptz not null default now()
);

-- 4. Resource & Media Library
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  resource_type text not null check (resource_type in ('pdf', 'word', 'audio', 'podcast', 'youtube', 'book')),
  category text not null default 'general',
  title_ar text not null,
  title_en text not null,
  description_ar text not null default '',
  description_en text not null default '',
  url text not null,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_bible_verses_book_ch on public.bible_verses(book_id, chapter);
create index if not exists idx_devotionals_date on public.devotionals(devotion_date desc);
create index if not exists idx_daily_journals_user on public.daily_journals(user_id, entry_date desc);
create index if not exists idx_prayers_created on public.prayers(created_at desc);
create index if not exists idx_lessons_created on public.lessons(created_at desc);
create index if not exists idx_resources_type on public.resources(resource_type);

-- 5. Enable RLS & Explicit GRANTs
alter table public.bible_books enable row level security;
alter table public.bible_verses enable row level security;
alter table public.bible_highlights enable row level security;
alter table public.bible_notes enable row level security;
alter table public.bible_bookmarks enable row level security;
alter table public.bible_characters enable row level security;
alter table public.devotionals enable row level security;
alter table public.daily_journals enable row level security;
alter table public.prayers enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_questions enable row level security;
alter table public.resources enable row level security;

grant select on public.bible_books, public.bible_verses, public.bible_characters, public.devotionals, public.prayers, public.lessons, public.lesson_questions, public.resources to anon;
grant select, insert, update, delete on public.bible_books, public.bible_verses, public.bible_highlights, public.bible_notes, public.bible_bookmarks, public.bible_characters, public.devotionals, public.daily_journals, public.prayers, public.lessons, public.lesson_questions, public.resources to authenticated;

-- Public Content Read + Admin Write Policies
drop policy if exists "Public read bible_books" on public.bible_books;
create policy "Public read bible_books" on public.bible_books for select using (true);
drop policy if exists "Admin manage bible_books" on public.bible_books;
create policy "Admin manage bible_books" on public.bible_books for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read bible_verses" on public.bible_verses;
create policy "Public read bible_verses" on public.bible_verses for select using (true);
drop policy if exists "Admin manage bible_verses" on public.bible_verses;
create policy "Admin manage bible_verses" on public.bible_verses for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read bible_characters" on public.bible_characters;
create policy "Public read bible_characters" on public.bible_characters for select using (true);
drop policy if exists "Admin manage bible_characters" on public.bible_characters;
create policy "Admin manage bible_characters" on public.bible_characters for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read devotionals" on public.devotionals;
create policy "Public read devotionals" on public.devotionals for select using (true);
drop policy if exists "Admin manage devotionals" on public.devotionals;
create policy "Admin manage devotionals" on public.devotionals for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read lessons" on public.lessons;
create policy "Public read lessons" on public.lessons for select using (true);
drop policy if exists "Admin manage lessons" on public.lessons;
create policy "Admin manage lessons" on public.lessons for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Public read resources" on public.resources;
create policy "Public read resources" on public.resources for select using (true);
drop policy if exists "Admin manage resources" on public.resources;
create policy "Admin manage resources" on public.resources for all using (public.is_admin()) with check (public.is_admin());

-- Private User-Isolated Policies (auth.uid() = user_id)
drop policy if exists "Users manage own highlights" on public.bible_highlights;
create policy "Users manage own highlights" on public.bible_highlights for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own notes" on public.bible_notes;
create policy "Users manage own notes" on public.bible_notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own bookmarks" on public.bible_bookmarks;
create policy "Users manage own bookmarks" on public.bible_bookmarks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own journals" on public.daily_journals;
create policy "Users manage own journals" on public.daily_journals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Shared Prayers & Lesson Questions
drop policy if exists "Public read prayers" on public.prayers;
create policy "Public read prayers" on public.prayers for select using (true);
drop policy if exists "Authenticated insert prayers" on public.prayers;
create policy "Authenticated insert prayers" on public.prayers for insert with check (auth.role() = 'authenticated');
drop policy if exists "Authenticated update prayers" on public.prayers;
create policy "Authenticated update prayers" on public.prayers for update using (auth.role() = 'authenticated');

drop policy if exists "Read lesson_questions" on public.lesson_questions;
create policy "Read lesson_questions" on public.lesson_questions for select using (status = 'answered' or auth.uid() = user_id or public.is_admin());
drop policy if exists "Authenticated ask lesson_questions" on public.lesson_questions;
create policy "Authenticated ask lesson_questions" on public.lesson_questions for insert with check (auth.role() = 'authenticated');
drop policy if exists "Admin reply lesson_questions" on public.lesson_questions;
create policy "Admin reply lesson_questions" on public.lesson_questions for update using (public.is_admin()) with check (public.is_admin());

-- 6. Storage Bucket for Resource Library
insert into storage.buckets (id, name, public)
values ('library-resources', 'library-resources', true)
on conflict (id) do nothing;

drop policy if exists "Public read library-resources" on storage.objects;
create policy "Public read library-resources" on storage.objects for select using (bucket_id = 'library-resources');
drop policy if exists "Admin upload library-resources" on storage.objects;
create policy "Admin upload library-resources" on storage.objects for insert with check (bucket_id = 'library-resources' and public.is_admin());
drop policy if exists "Admin delete library-resources" on storage.objects;
create policy "Admin delete library-resources" on storage.objects for delete using (bucket_id = 'library-resources' and public.is_admin());

-- 7. Seed Data (Public Domain / Classic Arabic & English)
insert into public.bible_books (id, testament, book_order, name_ar, name_en, chapters_count) values
  ('psa', 'OT', 19, 'مزامير', 'Psalms', 150),
  ('mat', 'NT', 40, 'متى', 'Matthew', 28),
  ('jhn', 'NT', 43, 'يوحنا', 'John', 21)
on conflict (id) do nothing;

insert into public.bible_verses (book_id, chapter, verse_number, text_ar, text_en) values
  ('psa', 119, 9, 'بِمَ يُزَكِّي الشَّابُّ طَرِيقَهُ؟ بِحِفْظِهِ إِيَّاهُ حَسَبَ كَلاَمِكَ.', 'How can a young person stay on the path of purity? By living according to your word.'),
  ('psa', 119, 10, 'بِكُلِّ قَلْبِي طَلَبْتُكَ. لاَ تُضِلَّنِي عَنْ وَصَايَاكَ.', 'I seek you with all my heart; do not let me stray from your commands.'),
  ('psa', 119, 11, 'خَبَأْتُ كَلاَمَكَ فِي قَلْبِي لِكَيْلاَ أُخْطِئَ إِلَيْكَ.', 'I have hidden your word in my heart that I might not sin against you.'),
  ('psa', 119, 105, 'سِرَاجٌ لِرِجْلِي كَلاَمُكَ وَنُورٌ لِسَبِيلِي.', 'Your word is a lamp for my feet, a light on my path.'),
  ('mat', 5, 14, 'أَنْتُمْ نُورُ الْعَالَمِ. لاَ يُمْكِنُ أَنْ تُخْفَى مَدِينَةٌ مَوْضُوعَةٌ عَلَى جَبَلٍ.', 'You are the light of the world. A town built on a hill cannot be hidden.'),
  ('mat', 5, 16, 'فَلْيُضِئْ نُورُكُمْ هَكَذَا قُدَّامَ النَّاسِ، لِكَيْ يَرَوْا أَعْمَالَكُمُ الْحَسَنَةَ، وَيُمَجِّدُوا أَبَاكُمُ الَّذِي فِي السَّمَاوَاتِ.', 'In the same way, let your light shine before others, that they may see your good deeds and glorify your Father in heaven.'),
  ('jhn', 3, 16, 'لأَنَّهُ هَكَذَا أَحَبَّ اللهُ الْعَالَمَ حَتَّى بَذَلَ ابْنَهُ الْوَحِيدَ، لِكَيْ لاَ يَهْلِكَ كُلُّ مَنْ يُؤْمِنُ بِهِ، بَلْ تَكُونُ لَهُ الْحَيَاةُ الأَبَدِيَّةُ.', 'For God so loved the world that he gave his one and only Son, that whoever believes in him shall not perish but have eternal life.')
on conflict (book_id, chapter, verse_number) do nothing;

insert into public.bible_characters (name_ar, name_en, title_ar, title_en, story_ar, story_en, related_verses, is_character_of_week) values
  ('داود النبي', 'King David', 'المرتل وصاحب القلب حسب قلب الله', 'The Psalmist & Man After God''s Heart', 'رعى الغنم بأمانة قبل أن يمسح ملكاً، وواجه جليات بالإيمان لا بالسلاح، وترك لنا سفر المزامير مدرسة للصلاة والتوبة.', 'Shepherded sheep faithfully before being anointed king, faced Goliath with faith, and gave us the Psalms.', 'مزمور 23 • 1 صموئيل 17', true),
  ('يوسف الصديق', 'Joseph', 'الأمين في الضيق والغفران', 'Faithful in Trial & Forgiveness', 'احتمل الحسد والسجن بأمانة وطهارة، ولم ينسَ الله في الرخاء، وغفر لإخوته قائلاً: أنتم قصدتم لي شراً أما الله فقصد به خيراً.', 'Endured betrayal and prison with integrity, and forgave his brothers recognizing God''s providence.', 'تكوين 39 • تكوين 50: 20', false)
on conflict do nothing;

insert into public.devotionals (devotion_date, title_ar, title_en, verse_ref_ar, verse_ref_en, verse_text_ar, verse_text_en, content_ar, content_en, prayer_ar, prayer_en, reading_plan_ar, reading_plan_en) values
  (current_date, 'كلمتك سراج لرجلي', 'Your Word Is a Lamp', 'مزمور 119 : 105', 'Psalm 119:105', 'سِرَاجٌ لِرِجْلِي كَلاَمُكَ وَنُورٌ لِسَبِيلِي.', 'Your word is a lamp for my feet, a light on my path.', 'في وسط انشغالات اليوم، تمنحنا كلمة الله نوراً هادئاً يكفي للخطوة التالية. لا نحتاج أن نرى الطريق كله دفعة واحدة، بل أن نسلك في نور الوصية اليوم.', 'Amid daily busyness, God''s Word gives steady light for our very next step.', 'يا رب، أنر قلبي بكلمتك واجعلني أميناً في خطواتي اليوم.', 'Lord, illuminate my heart with Your Word today.', 'مزمور 119 : 1 - 16', 'Psalm 119:1-16')
on conflict (devotion_date) do nothing;

insert into public.lessons (category, title_ar, title_en, summary_ar, summary_en, content_ar, content_en, bible_book_id, bible_chapter, bible_ref_label, is_upcoming) values
  ('spiritual_growth', 'كيف نحيا بكلمة الله عملياً؟', 'Living God''s Word Practically', 'تطبيقات عملية لحفظ وتأمل الكتاب المقدس يومياً.', 'Practical steps to meditate on and live Scripture daily.', '1. خصص وقتاً ثابتاً هادئاً.\n2. اقرأ ببطء واسأل: ماذا يكشف لي هذا النص عن الله؟\n3. اختر آية واحدة لتطبيقها خلال اليوم.', '1. Set aside quiet time.\n2. Read slowly and ask what it reveals about God.\n3. Choose one verse to practice today.', 'psa', 119, 'مزمور 119 : 9 - 16', false)
on conflict do nothing;

insert into public.resources (resource_type, category, title_ar, title_en, description_ar, description_en, url) values
  ('youtube', 'bible_study', 'مقدمة في دراسة الكتاب المقدس', 'Introduction to Bible Study', 'لقاء تأسيسي حول منهجية قراءة الأصحاح وتأمله.', 'Foundational session on how to read and meditate on a chapter.', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'),
  ('book', 'spiritual_growth', 'حياة الصلاة — قراءة مقترحة', 'Life of Prayer — Recommended Reading', 'كتاب روحي عملي لبناء مخدع يومي منتظم.', 'Practical spiritual book for building a daily prayer habit.', 'https://st-takla.org/')
on conflict do nothing;
