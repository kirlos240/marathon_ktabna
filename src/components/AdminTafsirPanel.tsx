import React, { useEffect, useState } from 'react';
import { BookOpen, Plus, Trash2, Upload } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BibleBook, BibleTafsir, bibleService } from '../services/bibleService';

export const AdminTafsirPanel: React.FC = () => {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const [books, setBooks] = useState<BibleBook[]>([]);
  const [bookId, setBookId] = useState('genesis');
  const [chapter, setChapter] = useState(1);
  const [verseNumber, setVerseNumber] = useState('');
  const [title, setTitle] = useState('');
  const [contentAr, setContentAr] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [sourceName, setSourceName] = useState('تفسير عيلة درس الكتاب');
  const [list, setList] = useState<BibleTafsir[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  const loadTafsirs = async (bId: string, ch: number) => {
    const items = await bibleService.getTafsir(bId, ch);
    setList(items);
  };

  useEffect(() => {
    bibleService.getBooks().then((b) => {
      setBooks(b);
      if (b.length > 0 && !b.some((x) => x.id === bookId)) {
        setBookId(b[0].id);
      }
    });
  }, []);

  useEffect(() => {
    if (bookId) {
      void loadTafsirs(bookId, chapter);
    }
  }, [bookId, chapter]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      await bibleService.upsertTafsir({
        bookId,
        chapterNumber: chapter,
        verseNumber: verseNumber ? Number(verseNumber) : null,
        title,
        contentAr,
        contentEn,
        sourceName,
      });
      setTitle('');
      setContentAr('');
      setContentEn('');
      setVerseNumber('');
      setStatusMsg(isAr ? 'تم حفظ التفسير بنجاح' : 'Tafsir saved!');
      await loadTafsirs(bookId, chapter);
    } catch (err: any) {
      setStatusMsg(err?.message || 'Error');
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusMsg('');
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.csv')) {
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        let count = 0;
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          if (cols.length >= 4) {
            await bibleService.upsertTafsir({
              bookId: cols[0] || bookId,
              chapterNumber: Number(cols[1]) || chapter,
              verseNumber: cols[2] ? Number(cols[2]) : null,
              title: cols[3] || '',
              contentAr: cols[4] || '',
              contentEn: cols[5] || '',
              sourceName: cols[6] || sourceName,
            });
            count++;
          }
        }
        setStatusMsg(isAr ? `تم استيراد ${count} تفسير من CSV` : `Imported ${count} rows from CSV`);
      } else {
        await bibleService.upsertTafsir({
          bookId,
          chapterNumber: chapter,
          verseNumber: null,
          title: file.name.replace(/\.[^/.]+$/, ''),
          contentAr: text,
          contentEn: '',
          sourceName,
        });
        setStatusMsg(isAr ? 'تم استيراد الملف كتفسير للأصحاح' : 'File imported as chapter commentary');
      }
      await loadTafsirs(bookId, chapter);
    } catch (err: any) {
      setStatusMsg(err?.message || 'Import failed');
    }
  };

  return (
    <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-[#5C162E] dark:text-[#D4AF37] flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          <span>{isAr ? 'إدارة التفاسير الخاصة (بدون روابط خارجية)' : 'Custom Tafsir Manager'}</span>
        </h3>
        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D4AF37]/20 text-[#5C162E] dark:text-[#D4AF37] text-xs font-bold cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          <span>{isAr ? 'استيراد CSV / نص' : 'Import CSV / Text'}</span>
          <input type="file" accept=".csv,.txt" onChange={handleImportFile} className="hidden" />
        </label>
      </div>

      {statusMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
          {statusMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <select
          value={bookId}
          onChange={(e) => setBookId(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30 text-xs font-bold"
        >
          {books.map((b) => (
            <option key={b.id} value={b.id}>
              {isAr ? b.nameAr : b.nameEn}
            </option>
          ))}
        </select>
        <input
          type="number"
          min={1}
          value={chapter}
          onChange={(e) => setChapter(Math.max(1, Number(e.target.value) || 1))}
          placeholder={isAr ? 'الأصحاح' : 'Chapter'}
          className="px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30 text-xs font-bold"
        />
        <input
          type="number"
          min={1}
          value={verseNumber}
          onChange={(e) => setVerseNumber(e.target.value)}
          placeholder={isAr ? 'رقم الآية (اختياري)' : 'Verse # (optional)'}
          className="px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30 text-xs font-bold"
        />
        <input
          type="text"
          value={sourceName}
          onChange={(e) => setSourceName(e.target.value)}
          placeholder={isAr ? 'المصدر' : 'Source'}
          className="px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30 text-xs font-bold"
        />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isAr ? 'عنوان التفسير' : 'Title'}
          className="md:col-span-4 px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30 text-xs font-bold"
        />
        <textarea
          rows={3}
          value={contentAr}
          onChange={(e) => setContentAr(e.target.value)}
          placeholder={isAr ? 'نص التفسير بالعربية...' : 'Arabic commentary...'}
          className="md:col-span-2 px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30 text-xs"
        />
        <textarea
          rows={3}
          value={contentEn}
          onChange={(e) => setContentEn(e.target.value)}
          placeholder={isAr ? 'نص التفسير بالإنجليزية (اختياري)...' : 'English commentary (optional)...'}
          className="md:col-span-2 px-3 py-2 rounded-xl border border-[#D4AF37]/30 bg-white dark:bg-black/30 text-xs"
        />
        <button
          type="submit"
          className="md:col-span-4 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#5C162E] text-white text-xs font-bold hover:bg-[#7A1E3D]"
        >
          <Plus className="w-4 h-4" />
          <span>{isAr ? 'إضافة / حفظ التفسير' : 'Save Tafsir'}</span>
        </button>
      </form>

      {list.length > 0 && (
        <div className="space-y-2 pt-2">
          {list.map((t) => (
            <div key={t.id} className="p-3 rounded-xl bg-[#FAF6F0] dark:bg-black/20 border border-[#D4AF37]/20 flex items-start justify-between gap-3">
              <div className="text-xs space-y-1">
                <p className="font-bold text-[#5C162E] dark:text-[#D4AF37]">
                  {t.title || (t.verseNumber ? `آية ${t.verseNumber}` : 'تفسير الأصحاح')} · {t.sourceName}
                </p>
                <p className="text-[#4A3525] dark:text-[#FAF6F0]/80 line-clamp-2">{t.contentAr || t.contentEn}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await bibleService.deleteTafsir(t.id);
                  await loadTafsirs(bookId, chapter);
                }}
                className="text-rose-500 hover:text-rose-700 p-1"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
