-- 006: Custom Tafsir System + Service Role Grants
-- Safe to re-run (idempotent)

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.bible_books, public.bible_verses to service_role;

-- Remove external tafsir_url column if present
alter table public.bible_books drop column if exists tafsir_url;

-- Create custom bible_tafsir table
create table if not exists public.bible_tafsir (
  id uuid primary key default gen_random_uuid(),
  book_id text not null references public.bible_books(id) on delete cascade,
  chapter_number int not null check (chapter_number >= 1),
  verse_number int,
  title text not null default '',
  content_ar text not null default '',
  content_en text not null default '',
  source_name text not null default 'تفسير عيلة درس الكتاب',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bible_tafsir_lookup
  on public.bible_tafsir (book_id, chapter_number, verse_number);

grant select on public.bible_tafsir to anon, authenticated;
grant insert, update, delete on public.bible_tafsir to authenticated;
grant select, insert, update, delete on public.bible_tafsir to service_role;

alter table public.bible_tafsir enable row level security;

drop policy if exists "Public read bible_tafsir" on public.bible_tafsir;
create policy "Public read bible_tafsir"
  on public.bible_tafsir for select using (true);

drop policy if exists "Admins manage bible_tafsir" on public.bible_tafsir;
create policy "Admins manage bible_tafsir"
  on public.bible_tafsir for all
  using (public.is_admin())
  with check (public.is_admin());
