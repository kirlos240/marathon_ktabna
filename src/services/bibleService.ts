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
  tafsirUrl?: string;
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
      tafsirUrl: r.tafsir_url || undefined,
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
};
