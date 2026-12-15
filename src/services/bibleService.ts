import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface BibleBook {
  id: string;
  slug?: string;
  testament: 'OT' | 'NT';
  isDeuterocanonical?: boolean;
  bookOrder: number;
  nameAr: string;
  nameEn: string;
  chaptersCount: number;
}

export interface BibleTafsir {
  id: string;
  bookId: string;
  chapterNumber: number;
  verseNumber: number | null;
  title: string;
  contentAr: string;
  contentEn: string;
  sourceName: string;
}

export interface BibleVerse {
  id: string;
  bookId: string;
  chapter: number;
  verseNumber: number;
  textAr: string;
  textEn: string;
}

export interface BibleCharacter {
  id: string;
  nameAr: string;
  nameEn: string;
  titleAr: string;
  titleEn: string;
  storyAr: string;
  storyEn: string;
  relatedVerses: string;
  isCharacterOfWeek: boolean;
}

export interface BibleNote {
  id: string;
  bookId: string;
  chapter: number;
  verseNumber: number;
  noteText: string;
}

export const bibleService = {
  async getBooks(): Promise<BibleBook[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('bible_books')
      .select('*')
      .order('book_order', { ascending: true });
    return (data || []).map((r) => ({
      id: r.id,
      slug: r.slug,
      testament: r.testament,
      isDeuterocanonical: Boolean(r.is_deuterocanonical),
      bookOrder: r.book_order,
      nameAr: r.name_ar,
      nameEn: r.name_en,
      chaptersCount: r.chapters_count,
    }));
  },

  async getVerses(bookId: string, chapter: number): Promise<BibleVerse[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('bible_verses')
      .select('*')
      .eq('book_id', bookId)
      .eq('chapter', chapter)
      .order('verse_number', { ascending: true });
    return (data || []).map((r) => ({
      id: r.id,
      bookId: r.book_id,
      chapter: r.chapter,
      verseNumber: r.verse_number,
      textAr: r.text_ar,
      textEn: r.text_en,
    }));
  },

  async getUserAnnotations(
    userId: string,
    bookId: string,
    chapter: number
  ): Promise<{
    highlights: number[];
    bookmarks: number[];
    notes: BibleNote[];
  }> {
    if (!isSupabaseConfigured || !supabase || !userId) {
      return { highlights: [], bookmarks: [], notes: [] };
    }
    const [hlRes, bmRes, ntRes] = await Promise.all([
      supabase
        .from('bible_highlights')
        .select('verse_number')
        .eq('user_id', userId)
        .eq('book_id', bookId)
        .eq('chapter', chapter),
      supabase
        .from('bible_bookmarks')
        .select('verse_number')
        .eq('user_id', userId)
        .eq('book_id', bookId)
        .eq('chapter', chapter),
      supabase
        .from('bible_notes')
        .select('id, book_id, chapter, verse_number, note_text')
        .eq('user_id', userId)
        .eq('book_id', bookId)
        .eq('chapter', chapter),
    ]);

    return {
      highlights: (hlRes.data || []).map((r) => r.verse_number),
      bookmarks: (bmRes.data || []).map((r) => r.verse_number),
      notes: (ntRes.data || []).map((r) => ({
        id: r.id,
        bookId: r.book_id,
        chapter: r.chapter,
        verseNumber: r.verse_number,
        noteText: r.note_text,
      })),
    };
  },

  async toggleHighlight(
    userId: string,
    bookId: string,
    chapter: number,
    verseNumber: number,
    currentlyHighlighted: boolean
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !userId) return;
    if (currentlyHighlighted) {
      await supabase
        .from('bible_highlights')
        .delete()
        .eq('user_id', userId)
        .eq('book_id', bookId)
        .eq('chapter', chapter)
        .eq('verse_number', verseNumber);
    } else {
      await supabase.from('bible_highlights').upsert({
        user_id: userId,
        book_id: bookId,
        chapter,
        verse_number: verseNumber,
      });
    }
  },

  async toggleBookmark(
    userId: string,
    bookId: string,
    chapter: number,
    verseNumber: number,
    currentlyBookmarked: boolean
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !userId) return;
    if (currentlyBookmarked) {
      await supabase
        .from('bible_bookmarks')
        .delete()
        .eq('user_id', userId)
        .eq('book_id', bookId)
        .eq('chapter', chapter)
        .eq('verse_number', verseNumber);
    } else {
      await supabase.from('bible_bookmarks').upsert({
        user_id: userId,
        book_id: bookId,
        chapter,
        verse_number: verseNumber,
      });
    }
  },

  async saveNote(
    userId: string,
    bookId: string,
    chapter: number,
    verseNumber: number,
    noteText: string
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !userId || !noteText.trim()) return;
    await supabase.from('bible_notes').insert({
      user_id: userId,
      book_id: bookId,
      chapter,
      verse_number: verseNumber,
      note_text: noteText.trim(),
    });
  },

  async getCharacters(): Promise<BibleCharacter[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('bible_characters')
      .select('*')
      .order('is_character_of_week', { ascending: false });
    return (data || []).map((r) => ({
      id: r.id,
      nameAr: r.name_ar,
      nameEn: r.name_en,
      titleAr: r.title_ar,
      titleEn: r.title_en,
      storyAr: r.story_ar,
      storyEn: r.story_en,
      relatedVerses: r.related_verses,
      isCharacterOfWeek: Boolean(r.is_character_of_week),
    }));
  },

  async getTafsir(bookId: string, chapterNumber: number): Promise<BibleTafsir[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('bible_tafsir')
      .select('*')
      .eq('book_id', bookId)
      .eq('chapter_number', chapterNumber)
      .order('verse_number', { ascending: true, nullsFirst: true });
    return (data || []).map((r: any) => ({
      id: r.id,
      bookId: r.book_id,
      chapterNumber: r.chapter_number,
      verseNumber: r.verse_number,
      title: r.title || '',
      contentAr: r.content_ar || '',
      contentEn: r.content_en || '',
      sourceName: r.source_name || 'تفسير عيلة درس الكتاب',
    }));
  },

  async upsertTafsir(payload: Omit<BibleTafsir, 'id'> & { id?: string }): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    const row = {
      book_id: payload.bookId,
      chapter_number: payload.chapterNumber,
      verse_number: payload.verseNumber,
      title: payload.title,
      content_ar: payload.contentAr,
      content_en: payload.contentEn,
      source_name: payload.sourceName || 'تفسير عيلة درس الكتاب',
      updated_at: new Date().toISOString(),
    };
    if (payload.id) {
      const { error } = await supabase.from('bible_tafsir').update(row).eq('id', payload.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('bible_tafsir').insert(row);
      if (error) throw error;
    }
  },

  async deleteTafsir(id: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    const { error } = await supabase.from('bible_tafsir').delete().eq('id', id);
    if (error) throw error;
  },

  async getAssignedReading(): Promise<{
    bookId: string | null;
    chapterNumber: number;
    note: string;
    date: string | null;
  }> {
    if (!isSupabaseConfigured || !supabase) {
      return { bookId: null, chapterNumber: 1, note: '', date: null };
    }
    const { data } = await supabase
      .from('app_settings')
      .select('assigned_book_id, assigned_chapter_number, assigned_note, assigned_date')
      .eq('id', 'default')
      .maybeSingle();
    return {
      bookId: data?.assigned_book_id || null,
      chapterNumber: data?.assigned_chapter_number || 1,
      note: data?.assigned_note || '',
      date: data?.assigned_date || null,
    };
  },

  async setAssignedReading(bookId: string, chapterNumber: number, note = ''): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    const { error } = await supabase
      .from('app_settings')
      .update({
        assigned_book_id: bookId,
        assigned_chapter_number: chapterNumber,
        assigned_note: note,
        assigned_date: new Date().toISOString().slice(0, 10),
      })
      .eq('id', 'default');
    if (error) throw error;
  },

  async completeAssignedReading(userId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !userId) return;
    const today = new Date().toISOString().slice(0, 10);
    const { data: existing } = await supabase
      .from('user_streaks')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    const current = existing?.last_activity_date === today ? existing.current_streak : (existing?.current_streak || 0) + 1;
    const longest = Math.max(current, existing?.longest_streak || 0);
    await supabase.from('user_streaks').upsert({
      user_id: userId,
      current_streak: current,
      longest_streak: longest,
      freeze_count: existing?.freeze_count ?? 1,
      last_activity_date: today,
      updated_at: new Date().toISOString(),
    });
  },
};
