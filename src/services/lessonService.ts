import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export interface LessonItem {
  id: string;
  category: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  contentAr: string;
  contentEn: string;
  bibleBookId: string | null;
  bibleChapter: number | null;
  bibleRefLabel: string;
  isUpcoming: boolean;
  scheduledDate: string | null;
}

export interface LessonQuestionItem {
  id: string;
  lessonId: string | null;
  isAnonymous: boolean;
  questionText: string;
  adminReply: string | null;
  status: 'open' | 'answered';
  createdAt: string;
}

export const lessonService = {
  async getLessons(): Promise<LessonItem[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('lessons')
      .select('*')
      .order('created_at', { ascending: false });
    return (data || []).map((r) => ({
      id: r.id,
      category: r.category,
      titleAr: r.title_ar,
      titleEn: r.title_en,
      summaryAr: r.summary_ar,
      summaryEn: r.summary_en,
      contentAr: r.content_ar,
      contentEn: r.content_en,
      bibleBookId: r.bible_book_id,
      bibleChapter: r.bible_chapter,
      bibleRefLabel: r.bible_ref_label,
      isUpcoming: Boolean(r.is_upcoming),
      scheduledDate: r.scheduled_date,
    }));
  },

  async getQuestions(): Promise<LessonQuestionItem[]> {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data } = await supabase
      .from('lesson_questions')
      .select('*')
      .order('created_at', { ascending: false });
    return (data || []).map((r) => ({
      id: r.id,
      lessonId: r.lesson_id,
      isAnonymous: Boolean(r.is_anonymous),
      questionText: r.question_text,
      adminReply: r.admin_reply,
      status: r.status,
      createdAt: r.created_at,
    }));
  },

  async askQuestion(
    userId: string | undefined,
    lessonId: string | null,
    questionText: string,
    isAnonymous = true
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !questionText.trim()) return;
    await supabase.from('lesson_questions').insert({
      user_id: userId || null,
      lesson_id: lessonId,
      is_anonymous: isAnonymous,
      question_text: questionText.trim(),
      status: 'open',
    });
  },

  async replyQuestion(questionId: string, adminReply: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase || !adminReply.trim()) return;
    await supabase
      .from('lesson_questions')
      .update({ admin_reply: adminReply.trim(), status: 'answered' })
      .eq('id', questionId);
  },
};
