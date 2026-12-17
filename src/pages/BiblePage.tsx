import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  Crown,
  Highlighter,
  Minus,
  Plus,
  Share2,
  StickyNote,
  Users,
} from 'lucide-react';
import { ShareCardModal } from '../components/ShareCardModal';
import { useApp } from '../contexts/AppContext';
import { useSessionReadTracker } from '../hooks/useSessionReadTracker';
import { supabase } from '../lib/supabaseClient';
import {
  BibleBook,
  BibleCharacter,
  BibleNote,
  BibleTafsir,
  bibleService,
  BibleVerse,
} from '../services/bibleService';

export const BiblePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { lang, currentMember, authProfile } = useApp();
  const [tab, setTab] = useState<'reader' | 'characters'>('reader');
  const [authUid, setAuthUid] = useState('');

  const [books, setBooks] = useState<BibleBook[]>([]);
  const [bookId, setBookId] = useState(searchParams.get('book') || 'genesis');
  const [chapter, setChapter] = useState(Number(searchParams.get('chapter')) || 1);
  useSessionReadTracker(currentMember?.id || authProfile?.id, `${bookId}:${chapter}`);
  const [verses, setVerses] = useState<BibleVerse[]>([]);
  const [fontSize, setFontSize] = useState(19);

  const [highlights, setHighlights] = useState<number[]>([]);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [notes, setNotes] = useState<BibleNote[]>([]);
  const [noteVerse, setNoteVerse] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [shareVerse, setShareVerse] = useState<BibleVerse | null>(null);

  const [characters, setCharacters] = useState<BibleCharacter[]>([]);
  const [tafsirs, setTafsirs] = useState<BibleTafsir[]>([]);
  const [assigned, setAssigned] = useState<{ bookId: string | null; chapterNumber: number; note: string }>({
    bookId: null,
    chapterNumber: 1,
    note: '',
  });
  const [readingDone, setReadingDone] = useState(false);
  const [selectedVerses, setSelectedVerses] = useState<number[]>([]);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [actionError, setActionError] = useState('');
  const activeUid = currentMember?.id || authProfile?.id || authUid;

  useEffect(() => {
    void supabase?.auth.getUser().then(({ data }) => {
      setAuthUid(data.user?.id || '');
    });
    void bibleService.getBooks().then(setBooks);
    void bibleService.getCharacters().then(setCharacters);
    void bibleService.getAssignedReading().then((res) => {
      setAssigned(res);
      if (!searchParams.get('book') && res.bookId) {
        setBookId(res.bookId);
        setChapter(res.chapterNumber || 1);
      }
    });
  }, []);

  const loadChapterData = async (uid: string, bId: string, ch: number) => {
    const [vList, tList] = await Promise.all([
      bibleService.getVerses(bId, ch),
      bibleService.getTafsir(bId, ch),
    ]);
    setVerses(vList);
    setTafsirs(tList);
    if (uid) {
      const ann = await bibleService.getUserAnnotations(uid, bId, ch);
      setHighlights(ann.highlights);
      setBookmarks(ann.bookmarks);
      setNotes(ann.notes);
    }
  };

  useEffect(() => {
    void loadChapterData(activeUid, bookId, chapter);
  }, [activeUid, bookId, chapter]);

  const activeBook = books.find((b) => b.id === bookId);
  const refLabel = `${activeBook ? (lang === 'ar' ? activeBook.nameAr : activeBook.nameEn) : bookId} ${chapter}`;

  return (
    <main className="mx-auto max-w-5xl px-3 sm:px-4 pt-5 pb-28 space-y-5">
      <div className="skeuo-inset rounded-2xl p-1.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setTab('reader')}
          className={`py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer ${tab === 'reader' ? 'skeuo-btn-maroon text-white' : 'text-[#5A3E35] dark:text-[#D7C3AE]'
            }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{lang === 'ar' ? 'قارئ الكتاب المقدس' : 'Bible Reader'}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('characters')}
          className={`py-2.5 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer ${tab === 'characters' ? 'skeuo-btn-maroon text-white' : 'text-[#5A3E35] dark:text-[#D7C3AE]'
            }`}
        >
          <Users className="w-4 h-4" />
          <span>{lang === 'ar' ? 'الشخصيات الكتابية' : 'Bible Characters'}</span>
        </button>
      </div>

      {assigned.bookId && (
        <div className="rounded-2xl p-4 bg-gradient-to-r from-[#5C162E] to-[#3B0C1C] text-white flex flex-wrap items-center justify-between gap-3 shadow">
          <div className="space-y-0.5">
            <p className="text-xs font-black text-[#FAE084]">
              {lang === 'ar' ? 'قراءة اليوم المقررة من العيلة' : "Today's Family Assigned Reading"}
            </p>
            <p className="text-xs text-white/85">
              {books.find((b) => b.id === assigned.bookId)?.[lang === 'ar' ? 'nameAr' : 'nameEn'] || assigned.bookId} {assigned.chapterNumber}
              {assigned.note ? ` — ${assigned.note}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(bookId !== assigned.bookId || chapter !== assigned.chapterNumber) && (
              <button
                type="button"
                onClick={() => {
                  setBookId(assigned.bookId!);
                  setChapter(assigned.chapterNumber);
                }}
                className="px-3 py-1.5 rounded-xl bg-white/15 text-xs font-bold hover:bg-white/25"
              >
                {lang === 'ar' ? 'انتقال للقراءة' : 'Go to Reading'}
              </button>
            )}
            <button
              type="button"
              disabled={!authUid || readingDone}
              onClick={async () => {
                await bibleService.completeAssignedReading(authUid);
                setReadingDone(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#D4AF37] text-[#2D1B15] text-xs font-black disabled:opacity-60"
            >
              {readingDone ? (lang === 'ar' ? 'تم التسجيل ✓' : 'Completed ✓') : (lang === 'ar' ? 'أتممت القراءة' : 'Mark Completed')}
            </button>
          </div>
        </div>
      )}

      {tab === 'reader' ? (
        <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-4 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                className="skeuo-inset rounded-xl px-3 py-2 text-xs font-black outline-none"
              >
                <optgroup label={lang === 'ar' ? 'العهد القديم' : 'Old Testament'}>
                  {books.filter((b) => b.testament === 'OT' && !b.isDeuterocanonical).map((b) => (
                    <option key={b.id} value={b.id}>
                      {lang === 'ar' ? b.nameAr : b.nameEn}
                    </option>
                  ))}
                </optgroup>
                {books.some((b) => b.isDeuterocanonical) && (
                  <optgroup label={lang === 'ar' ? 'الأسفار القانونية الثانية' : 'Deuterocanonical'}>
                    {books.filter((b) => b.isDeuterocanonical).map((b) => (
                      <option key={b.id} value={b.id}>
                        {lang === 'ar' ? b.nameAr : b.nameEn}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label={lang === 'ar' ? 'العهد الجديد' : 'New Testament'}>
                  {books.filter((b) => b.testament === 'NT').map((b) => (
                    <option key={b.id} value={b.id}>
                      {lang === 'ar' ? b.nameAr : b.nameEn}
                    </option>
                  ))}
                </optgroup>
              </select>
              <input
                type="number"
                min={1}
                max={activeBook?.chaptersCount || 150}
                value={chapter}
                onChange={(e) => setChapter(Math.max(1, Number(e.target.value) || 1))}
                className="w-20 skeuo-inset rounded-xl px-3 py-2 text-xs font-black text-center outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.max(15, f - 2))}
                className="skeuo-btn skeuo-btn-parchment px-2.5 py-1.5 text-xs"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFontSize((f) => Math.min(28, f + 2))}
                className="skeuo-btn skeuo-btn-parchment px-2.5 py-1.5 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {verses.length === 0 ? (
            <div className="skeuo-inset rounded-2xl p-6 text-center text-xs font-bold text-[#7C6055]">
              {lang === 'ar'
                ? 'لا توجد آيات مضافة لهذا الأصحاح بعد (جرّب مزامير 119 أو متى 5 أو يوحنا 3).'
                : 'No verses seeded for this chapter yet (try Psalms 119, Matthew 5, or John 3).'}
            </div>
          ) : (
            <div className="space-y-3">
              {verses.map((v) => {
                const isHl = highlights.includes(v.verseNumber);
                const isBm = bookmarks.includes(v.verseNumber);
                const vNotes = notes.filter((n) => n.verseNumber === v.verseNumber);
                return (
                  <div
                    key={v.id}
                    className={`rounded-2xl p-4 space-y-2 transition-all ${isHl ? 'bg-[#F2D56F]/30 ring-2 ring-[#D4AF37]' : 'skeuo-inset'
                      }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-full skeuo-wax-seal text-[#FAE084] text-xs font-black flex items-center justify-center shrink-0 mt-1">
                        {v.verseNumber}
                      </span>
                      <p
                        className="font-scripture leading-loose flex-1 text-[#2D1B15] dark:text-[#F5EBD9]"
                        style={{ fontSize: `${fontSize}px` }}
                      >
                        {lang === 'ar' ? v.textAr : v.textEn}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await bibleService.toggleHighlight(authUid, bookId, chapter, v.verseNumber, isHl);
                          await loadChapterData(authUid, bookId, chapter);
                        }}
                        className={`skeuo-btn px-2.5 py-1 text-[11px] ${isHl ? 'skeuo-btn-gold' : 'skeuo-btn-parchment'
                          }`}
                      >
                        <Highlighter className="w-3 h-3" />
                        <span>{lang === 'ar' ? 'تظليل' : 'Highlight'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          await bibleService.toggleBookmark(authUid, bookId, chapter, v.verseNumber, isBm);
                          await loadChapterData(authUid, bookId, chapter);
                        }}
                        className={`skeuo-btn px-2.5 py-1 text-[11px] ${isBm ? 'skeuo-btn-maroon text-white' : 'skeuo-btn-parchment'
                          }`}
                      >
                        <Bookmark className="w-3 h-3" />
                        <span>{lang === 'ar' ? 'إشارة' : 'Bookmark'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setNoteVerse(noteVerse === v.verseNumber ? null : v.verseNumber)}
                        className="skeuo-btn skeuo-btn-parchment px-2.5 py-1 text-[11px]"
                      >
                        <StickyNote className="w-3 h-3" />
                        <span>{lang === 'ar' ? 'ملاحظة' : 'Note'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShareVerse(v)}
                        className="skeuo-btn skeuo-btn-parchment px-2.5 py-1 text-[11px]"
                      >
                        <Share2 className="w-3 h-3" />
                        <span>{lang === 'ar' ? 'مشاركة' : 'Share'}</span>
                      </button>
                    </div>

                    {vNotes.map((n) => (
                      <div key={n.id} className="rounded-xl bg-white/60 dark:bg-black/30 p-2 text-xs font-bold">
                        📝 {n.noteText}
                      </div>
                    ))}

                    {noteVerse === v.verseNumber && (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                          placeholder={lang === 'ar' ? 'اكتب تأملك الشخصي...' : 'Write personal note...'}
                          className="flex-1 rounded-xl bg-white/80 dark:bg-black/40 px-3 py-1.5 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            await bibleService.saveNote(authUid, bookId, chapter, v.verseNumber, noteDraft);
                            setNoteDraft('');
                            setNoteVerse(null);
                            await loadChapterData(authUid, bookId, chapter);
                          }}
                          className="skeuo-btn skeuo-btn-gold px-3 py-1.5 text-xs"
                        >
                          {lang === 'ar' ? 'حفظ' : 'Save'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Custom Tafsir Panel */}
          <div className="pt-4 border-t border-[#D4AF37]/25 space-y-3">
            <h3 className="text-sm font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              <span>{lang === 'ar' ? 'التفسير والتأملات' : 'Tafsir & Commentary'}</span>
            </h3>
            {tafsirs.length === 0 ? (
              <p className="text-xs text-[#7C6055] dark:text-[#D7C3AE]">
                {lang === 'ar'
                  ? 'لا يوجد تفسير مضاف لهذا الأصحاح بعد.'
                  : 'No commentary added for this chapter yet.'}
              </p>
            ) : (
              <div className="space-y-3">
                {tafsirs.map((t) => (
                  <div key={t.id} className="skeuo-inset rounded-2xl p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-black text-[#5C162E] dark:text-[#FAE084]">
                      <span>
                        {t.title || (t.verseNumber ? (lang === 'ar' ? `آية ${t.verseNumber}` : `Verse ${t.verseNumber}`) : (lang === 'ar' ? 'تفسير الأصحاح' : 'Chapter Commentary'))}
                      </span>
                      <span className="text-[10px] font-bold text-[#7C6055] dark:text-[#D7C3AE]">{t.sourceName}</span>
                    </div>
                    <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-line text-[#2D1B15] dark:text-[#F5EBD9]">
                      {lang === 'ar' ? (t.contentAr || t.contentEn) : (t.contentEn || t.contentAr)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {characters.map((ch) => (
            <div
              key={ch.id}
              className={`rounded-3xl p-5 space-y-2.5 ${ch.isCharacterOfWeek
                ? 'skeuo-maroon-panel skeuo-stitched ring-2 ring-[#D4AF37]'
                : 'skeuo-parchment skeuo-stitched'
                }`}
            >
              {ch.isCharacterOfWeek && (
                <span className="skeuo-brass px-3 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  <span>{lang === 'ar' ? 'شخصية الأسبوع' : 'Character of the Week'}</span>
                </span>
              )}
              <h3
                className={`text-lg font-black ${ch.isCharacterOfWeek ? 'text-[#FAE084]' : 'text-[#5C162E] dark:text-[#FAE084]'
                  }`}
              >
                {lang === 'ar' ? ch.nameAr : ch.nameEn}
              </h3>
              <div className="text-xs font-bold opacity-85">
                {lang === 'ar' ? ch.titleAr : ch.titleEn}
              </div>
              <p className="text-xs leading-relaxed opacity-90">
                {lang === 'ar' ? ch.storyAr : ch.storyEn}
              </p>
              <div className="text-[11px] font-black text-[#D4AF37]">{ch.relatedVerses}</div>
            </div>
          ))}
        </section>
      )}

      {selectedVerses.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-2xl rounded-2xl bg-[#5C162E] text-white px-4 py-3 shadow-2xl border border-[#D4AF37] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-black text-[#FAE084]">
            {lang === 'ar' ? `تم تحديد ${selectedVerses.length} آيات` : `${selectedVerses.length} verses selected`}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                if (!activeUid) return;
                for (const vNum of selectedVerses) {
                  await bibleService.toggleHighlight(activeUid, bookId, chapter, vNum, highlights.includes(vNum));
                }
                await loadChapterData(activeUid, bookId, chapter);
              }}
              className="px-3 py-1.5 rounded-xl bg-white/15 font-bold"
            >
              {lang === 'ar' ? 'تظليل' : 'Highlight'}
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!activeUid) return;
                for (const vNum of selectedVerses) {
                  await bibleService.toggleBookmark(activeUid, bookId, chapter, vNum, bookmarks.includes(vNum));
                }
                await loadChapterData(activeUid, bookId, chapter);
              }}
              className="px-3 py-1.5 rounded-xl bg-white/15 font-bold"
            >
              {lang === 'ar' ? 'إشارة' : 'Bookmark'}
            </button>
            <button
              type="button"
              onClick={async () => {
                const nums = [...selectedVerses].sort((a, b) => a - b);
                const isContiguous = nums.every((n, idx) => idx === 0 || n === nums[idx - 1] + 1);
                const rangeStr = nums.length === 1 ? `${nums[0]}` : isContiguous ? `${nums[0]}-${nums[nums.length - 1]}` : nums.join('، ');
                const combined = nums
                  .map((n) => {
                    const v = verses.find((x) => x.verseNumber === n);
                    return v ? `(${n}) ${lang === 'ar' ? v.textAr : v.textEn}` : '';
                  })
                  .filter(Boolean)
                  .join(' ');
                const shareText = `${combined}\n— ${refLabel}: ${rangeStr}`;
                if (navigator.share) {
                  try {
                    await navigator.share({ title: `${refLabel}: ${rangeStr}`, text: shareText });
                    return;
                  } catch {
                    // fallback to clipboard
                  }
                }
                await navigator.clipboard.writeText(shareText);
                setCopiedMsg(true);
                setTimeout(() => setCopiedMsg(false), 2000);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#D4AF37] text-[#2D1B15] font-black"
            >
              {copiedMsg ? (lang === 'ar' ? 'تم النسخ ✓' : 'Copied ✓') : (lang === 'ar' ? 'مشاركة / نسخ' : 'Share / Copy')}
            </button>
            <button
              type="button"
              onClick={() => setSelectedVerses([])}
              className="px-3 py-1.5 rounded-xl bg-white/15 font-bold"
            >
              {lang === 'ar' ? 'إلغاء التحديد' : 'Clear'}
            </button>
          </div>
        </div>
      )}

      {shareVerse && (
        <ShareCardModal
          isOpen={true}
          onClose={() => setShareVerse(null)}
          verseText={lang === 'ar' ? shareVerse.textAr : shareVerse.textEn}
          reference={`${refLabel} : ${shareVerse.verseNumber}`}
          stageNumber={1}
        />
      )}
    </main>
  );
};
