import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, CheckCircle2, HelpCircle, Send } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { supabase } from '../lib/supabaseClient';
import { LessonItem, LessonQuestionItem, lessonService } from '../services/lessonService';

export const LessonsPage: React.FC = () => {
  const { lang } = useApp();
  const navigate = useNavigate();
  const [authUid, setAuthUid] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);

  const [lessons, setLessons] = useState<LessonItem[]>([]);
  const [questions, setQuestions] = useState<LessonQuestionItem[]>([]);
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [questionDraft, setQuestionDraft] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    void supabase?.auth.getUser().then(async ({ data }) => {
      const uid = data.user?.id || '';
      setAuthUid(uid);
      if (uid && supabase) {
        const { data: roleRow } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', uid)
          .maybeSingle();
        setIsAdmin(roleRow?.role === 'admin' || roleRow?.role === 'super_admin');
      }
    });
    void lessonService.getLessons().then((list) => {
      setLessons(list);
      if (list[0]?.id) setSelectedLessonId(list[0].id);
    });
    void lessonService.getQuestions().then(setQuestions);
  }, []);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionDraft.trim()) return;
    await lessonService.askQuestion(authUid || undefined, selectedLessonId || null, questionDraft, true);
    setQuestionDraft('');
    setQuestions(await lessonService.getQuestions());
  };

  return (
    <main className="mx-auto max-w-5xl px-3 sm:px-4 pt-5 pb-28 space-y-6">
      <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-5 sm:p-7 space-y-4">
        <h1 className="text-2xl font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
          <BookOpen className="w-6 h-6" />
          <span>{lang === 'ar' ? 'مكتبة تحضير الدروس' : 'Lesson Preparation Library'}</span>
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {lessons.map((ls) => (
            <div key={ls.id} className="skeuo-inset rounded-2xl p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="skeuo-brass px-2.5 py-0.5 rounded-full text-[10px] font-black">
                  {ls.category}
                </span>
                {ls.isUpcoming && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-black">
                    {lang === 'ar' ? 'قادم' : 'Upcoming'}
                  </span>
                )}
              </div>
              <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                {lang === 'ar' ? ls.titleAr : ls.titleEn}
              </h2>
              <p className="font-bold opacity-85">{lang === 'ar' ? ls.summaryAr : ls.summaryEn}</p>
              <p className="whitespace-pre-line leading-relaxed opacity-90">
                {lang === 'ar' ? ls.contentAr : ls.contentEn}
              </p>
              {ls.bibleBookId && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/bible?book=${ls.bibleBookId}&chapter=${ls.bibleChapter || 1}`)
                  }
                  className="skeuo-btn skeuo-btn-gold px-3 py-1.5 text-[11px]"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar' ? `فتح في القارئ (${ls.bibleRefLabel})` : `Open in Reader (${ls.bibleRefLabel})`}
                  </span>
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Anonymous Questions & Admin Replies */}
      <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-5 sm:p-7 space-y-4 text-xs">
        <h2 className="text-lg font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
          <HelpCircle className="w-5 h-5" />
          <span>{lang === 'ar' ? 'اسأل سؤالاً مجهولاً حول الدرس' : 'Ask an Anonymous Lesson Question'}</span>
        </h2>

        <form onSubmit={handleAsk} className="space-y-2.5">
          <textarea
            rows={2}
            required
            value={questionDraft}
            onChange={(e) => setQuestionDraft(e.target.value)}
            placeholder={
              lang === 'ar'
                ? 'اكتب سؤالك بسرية تامة ليُجيب عليه الخدام...'
                : 'Ask your question anonymously...'
            }
            className="w-full skeuo-inset rounded-xl p-3 outline-none resize-none"
          />
          <button type="submit" className="skeuo-btn skeuo-btn-maroon px-5 py-2.5 text-xs">
            <Send className="w-3.5 h-3.5 text-[#FAE084]" />
            <span>{lang === 'ar' ? 'إرسال السؤال' : 'Submit Question'}</span>
          </button>
        </form>

        <div className="space-y-2.5 pt-2">
          {questions.map((q) => (
            <div key={q.id} className="skeuo-inset rounded-2xl p-3.5 space-y-2">
              <div className="font-black text-[#5C162E] dark:text-[#FAE084]">{q.questionText}</div>
              {q.adminReply ? (
                <div className="text-emerald-700 dark:text-emerald-300 font-bold flex items-start gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{q.adminReply}</span>
                </div>
              ) : isAdmin ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyDrafts[q.id] || ''}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder={lang === 'ar' ? 'اكتب رد الخادم...' : 'Admin reply...'}
                    className="flex-1 rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 outline-none"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await lessonService.replyQuestion(q.id, replyDrafts[q.id] || '');
                      setQuestions(await lessonService.getQuestions());
                    }}
                    className="skeuo-btn skeuo-btn-gold px-3 py-1.5 text-[11px]"
                  >
                    {lang === 'ar' ? 'رد' : 'Reply'}
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
};
