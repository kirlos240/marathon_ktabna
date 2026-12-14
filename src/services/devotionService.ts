import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface DevotionalItem {
  id: string;
  devotionDate: string;
  titleAr: string;
  titleEn: string;
  verseRefAr: string;
  verseRefEn: string;
  verseTextAr: string;
  verseTextEn: string;
  contentAr: string;
  contentEn: string;
  prayerAr: string;
  prayerEn: string;
  readingPlanAr: string;
  readingPlanEn: string;
}

export interface DailyJournal {
  id?: string;
  entryDate: string;
  mood: string;
  gratitudeText: string;
  personalGoal: string;
}

export interface PrayerItem {
  id: string;
  authorName: string;
  isAnonymous: boolean;
  requestText: string;
  prayCount: number;
  createdAt: string;
}

export const devotionService = {
  async getTodayDevotional(): Promise<DevotionalItem | null> {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data } = await supabase
      .from('devotionals')
      .select('*')
      .order('devotion_date', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!data) return null;
    return {
      id: data.id,
      devotionDate: data.devotion_date,
      titleAr: data.title_ar,
      titleEn: data.title_en,
      verseRefAr: data.verse_ref_ar,
      verseRefEn: data.verse_ref_en,
      verseTextAr: data.verse_text_ar,
      verseTextEn: data.verse_text_en,
      contentAr: data.content_ar,
      contentEn: data.content_en,
      prayerAr: data.prayer_ar,
      prayerEn: data.prayer_en,
      readingPlanAr: data.reading_plan_ar,
      readingPlanEn: data.reading_plan_en,
    };
  },

  async getTodayJournal(userId: string): Promise<DailyJournal | null> {
    if (!isSupabaseConfigured || !supabase || !userId) return null;
    const today = new Date().toISOString().slice(0, 10);
    const { data } = await supabase
      .from('daily_journals')
      .select('*')
      .eq('user_id', userId)
      .eq('entry_date', today)
      .maybeSingle();
    if (!data) return null;
    return {
      id: data.id,
      entryDate: data.entry_date,
      mood: data.mood,
      gratitudeText: data.gratitude_text,
      personalGoal: data.personal_goal,
    };
  },

  async saveJournal(userId: string, journal: DailyJournal): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !userId) return;
    await supabase.from('daily_journals').upsert(
      {
        user_id: userId,
        entry_date: journal.entryDate,
        mood: journal.mood,
        gratitude_text: journal.gratitudeText,
        personal_goal: journal.personalGoal,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,entry_date' }
    );
  },

  async getPrayers(): Promise<PrayerItem[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('prayers')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40);
    return (data || []).map((r) => ({
      id: r.id,
      authorName: r.is_anonymous ? 'مجهول' : r.author_name,
      isAnonymous: Boolean(r.is_anonymous),
      requestText: r.request_text,
      prayCount: Number(r.pray_count || 0),
      createdAt: r.created_at,
    }));
  },

  async addPrayer(
    userId: string | undefined,
    authorName: string,
    requestText: string,
    isAnonymous: boolean
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !requestText.trim()) return;
    await supabase.from('prayers').insert({
      user_id: userId || null,
      author_name: isAnonymous ? 'مجهول' : authorName.trim() || 'عضو',
      is_anonymous: isAnonymous,
      request_text: requestText.trim(),
    });
  },

  async incrementPrayCount(prayerId: string, currentCount: number): Promise<void> {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase
      .from('prayers')
      .update({ pray_count: currentCount + 1 })
      .eq('id', prayerId);
  },
};
