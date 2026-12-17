-- 014: Allow phone/code members (currentMember) to manage bible_highlights, bible_bookmarks, bible_notes
-- Safe to re-run (idempotent)

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.bible_highlights, public.bible_bookmarks, public.bible_notes to anon, authenticated;

drop policy if exists "Users manage own highlights" on public.bible_highlights;
drop policy if exists "Members manage bible_highlights" on public.bible_highlights;
create policy "Members manage bible_highlights"
  on public.bible_highlights for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Users manage own bookmarks" on public.bible_bookmarks;
drop policy if exists "Members manage bible_bookmarks" on public.bible_bookmarks;
create policy "Members manage bible_bookmarks"
  on public.bible_bookmarks for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Users manage own notes" on public.bible_notes;
drop policy if exists "Members manage bible_notes" on public.bible_notes;
create policy "Members manage bible_notes"
  on public.bible_notes for all
  to anon, authenticated
  using (true)
  with check (true);
