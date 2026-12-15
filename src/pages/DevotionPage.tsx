import React, { useEffect, useState } from 'react';
import { BookOpen, Heart, Lock, Send, Sparkles, Sun } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  DailyJournal,
  DevotionalItem,
  devotionService,
  PrayerItem,
} from '../services/devotionService';
import { supabase } from '../lib/supabaseClient';

export const DevotionPage: React.FC = () => {
  const { authProfile, lang } = useApp();
  const [authUid, setAuthUid] = useState<string>('');
  const [devotion, setDevotion] = useState<DevotionalItem | null>(null);
  const [prayers, setPrayers] = useState<PrayerItem[]>([]);

  const [mood, setMood] = useState('grateful');
  const [gratitudeText, setGratitudeText] = useState('');
  const [personalGoal, setPersonalGoal] = useState('');
  const [journalSaved, setJournalSaved] = useState(false);

  const [prayerText, setPrayerText] = useState('');
  const [prayerAnon, setPrayerAnon] = useState(false);

  useEffect(() => {
    void supabase?.auth.getUser().then(({ data }) => {
      const uid = data.user?.id || '';
      setAuthUid(uid);
      if (uid) {
        void devotionService.getTodayJournal(uid).then((j) => {
          if (j) {
            setMood(j.mood);
            setGratitudeText(j.gratitudeText);
            setPersonalGoal(j.personalGoal);
          }
        });
      }
    });
    void devotionService.getTodayDevotional().then(setDevotion);
    void devotionService.getPrayers().then(setPrayers);
  }, []);

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUid) return;
    const payload: DailyJournal = {
      entryDate: new Date().toISOString().slice(0, 10),
      mood,
      gratitudeText,
      personalGoal,
    };
    await devotionService.saveJournal(authUid, payload);
    setJournalSaved(true);
    setTimeout(() => setJournalSaved(false), 2200);
  };

  const handleAddPrayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prayerText.trim()) return;
    await devotionService.addPrayer(
      authUid || undefined,
      authProfile?.fullName || 'عضو',
      prayerText,
      prayerAnon
    );
    setPrayerText('');
    setPrayers(await devotionService.getPrayers());
  };

  return (
    <main className="mx-auto max-w-5xl px-3 sm:px-4 pt-5 pb-28 space-y-6">
      {/* Daily Devotional */}
      <section className="skeuo-maroon-panel skeuo-stitched rounded-[2rem] p-5 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-[#FAE084] text-xs font-black">
          <Sun className="w-4 h-4" />
          <span>{lang === 'ar' ? 'التأمل اليومي وخطة القراءة' : 'Daily Devotion & Reading Plan'}</span>
        </div>

        {devotion ? (
          <>
            <h1 className="text-2xl sm:text-3xl font-black text-[#FFF7E6]">
              {lang === 'ar' ? devotion.titleAr : devotion.titleEn}
            </h1>
            <div className="rounded-2xl bg-black/25 border border-[#D4AF37]/40 p-4 space-y-1.5">
              <p className="font-scripture text-lg sm:text-xl text-[#FAE084]">
                «{lang === 'ar' ? devotion.verseTextAr : devotion.verseTextEn}»
              </p>
              <div className="text-xs font-bold text-[#E8DCC8]">
                {lang === 'ar' ? devotion.verseRefAr : devotion.verseRefEn}
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#F5EBD9]">
              {lang === 'ar' ? devotion.contentAr : devotion.contentEn}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="rounded-2xl bg-black/25 p-3.5 space-y-1">
                <div className="font-black text-[#FAE084]">
                  {lang === 'ar' ? 'صلاة اليوم' : 'Today’s Prayer'}
                </div>
                <p className="text-[#E8DCC8]">
                  {lang === 'ar' ? devotion.prayerAr : devotion.prayerEn}
                </p>
              </div>
              <div className="rounded-2xl bg-black/25 p-3.5 space-y-1">
                <div className="font-black text-[#FAE084] flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'خطة القراءة اليومية' : 'Reading Plan'}</span>
                </div>
                <p className="text-[#E8DCC8]">
                  {lang === 'ar' ? devotion.readingPlanAr : devotion.readingPlanEn}
                </p>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-[#E8DCC8]">
            {lang === 'ar'
              ? 'قم بتشغيل 002_phase2_spiritual_content.sql لإظهار التأمل اليومي.'
              : 'Run 002_phase2_spiritual_content.sql to load today’s devotion.'}
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Private Gratitude & Goals Journal */}
        <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
              <Lock className="w-4 h-4" />
              <span>{lang === 'ar' ? 'يوميات الامتنان والأهداف (خاصة)' : 'Private Gratitude & Goals'}</span>
            </h2>
          </div>

          <form onSubmit={handleSaveJournal} className="space-y-3 text-xs">
            <div>
              <label className="font-bold block mb-1">
                {lang === 'ar' ? 'حالتك اليوم' : 'Today’s Mood'}
              </label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="w-full skeuo-inset rounded-xl px-3 py-2 font-bold outline-none"
              >
                <option value="grateful">{lang === 'ar' ? '🙏 شاكر وممتن' : '🙏 Grateful'}</option>
                <option value="peaceful">{lang === 'ar' ? '🕊️ مطمئن' : '🕊️ Peaceful'}</option>
                <option value="hopeful">{lang === 'ar' ? '✨ متفائل' : '✨ Hopeful'}</option>
                <option value="tired">{lang === 'ar' ? '🕯️ محتاج تعزية' : '🕯️ Need Comfort'}</option>
              </select>
            </div>

            <div>
              <label className="font-bold block mb-1">
                {lang === 'ar' ? 'أشكر الله اليوم على:' : 'Grateful for today:'}
              </label>
              <textarea
                rows={3}
                value={gratitudeText}
                onChange={(e) => setGratitudeText(e.target.value)}
                placeholder={lang === 'ar' ? 'اكتب 3 نعم تشكر الله عليها...' : 'Write 3 blessings...'}
                className="w-full skeuo-inset rounded-xl p-3 outline-none resize-none"
              />
            </div>

            <div>
              <label className="font-bold block mb-1">
                {lang === 'ar' ? 'هدفي الشخصي اليوم:' : 'My Personal Goal:'}
              </label>
              <input
                type="text"
                value={personalGoal}
                onChange={(e) => setPersonalGoal(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: أقرأ مزمور قبل النوم' : 'e.g. Read a Psalm tonight'}
                className="w-full skeuo-inset rounded-xl px-3 py-2.5 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!authUid}
              className="skeuo-btn skeuo-btn-maroon w-full py-2.5 text-xs"
            >
              <Sparkles className="w-4 h-4 text-[#FAE084]" />
              <span>
                {journalSaved
                  ? lang === 'ar'
                    ? 'تم الحفظ بسرية!'
                    : 'Saved Privately!'
                  : lang === 'ar'
                    ? 'حفظ يومياتي'
                    : 'Save Private Journal'}
              </span>
            </button>
          </form>
        </section>

        {/* Shared Prayer Wall */}
        <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-4">
          <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
            <Heart className="w-4 h-4 text-rose-600" />
            <span>{lang === 'ar' ? 'حائط الصلاة المشترك' : 'Family Prayer Wall'}</span>
          </h2>

          <form onSubmit={handleAddPrayer} className="space-y-2 text-xs">
            <textarea
              rows={2}
              required
              value={prayerText}
              onChange={(e) => setPrayerText(e.target.value)}
              placeholder={lang === 'ar' ? 'اكتب طلبة صلاة ليصلي معك إخوتك...' : 'Share a prayer request...'}
              className="w-full skeuo-inset rounded-xl p-3 outline-none resize-none"
            />
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={prayerAnon}
                  onChange={(e) => setPrayerAnon(e.target.checked)}
                />
                <span>{lang === 'ar' ? 'نشر كمجهول' : 'Post Anonymously'}</span>
              </label>
              <button type="submit" className="skeuo-btn skeuo-btn-gold px-4 py-2 text-xs">
                <Send className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'إرسال الطلبة' : 'Post Prayer'}</span>
              </button>
            </div>
          </form>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pe-1 text-xs">
            {prayers.map((p) => (
              <div key={p.id} className="skeuo-inset rounded-2xl p-3 space-y-1.5">
                <div className="flex items-center justify-between font-black text-[#5C162E] dark:text-[#FAE084]">
                  <span>{p.authorName}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await devotionService.incrementPrayCount(p.id, p.prayCount);
                      setPrayers(await devotionService.getPrayers());
                    }}
                    className="skeuo-btn skeuo-btn-parchment px-2.5 py-1 text-[10px]"
                  >
                    🙏 {lang === 'ar' ? 'صلّيت' : 'Prayed'} ({p.prayCount})
                  </button>
                </div>
                <p className="leading-relaxed">{p.requestText}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};
