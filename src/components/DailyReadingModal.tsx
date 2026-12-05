import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  Coins,
  Copy,
  Heart,
  Minus,
  Plus,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { dataService } from '../services/dataService';
import { Stage, VerseLine } from '../types/models';
import { ShareCardModal } from './ShareCardModal';

interface DailyReadingModalProps {
  stage: Stage | null;
  onClose: () => void;
}

export const DailyReadingModal: React.FC<DailyReadingModalProps> = ({ stage, onClose }) => {
  const { user, setUser, lang, t } = useApp();
  const [fontSize, setFontSize] = useState(19);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [copiedBulk, setCopiedBulk] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  useEffect(() => {
    setSelectedNumbers([]);
  }, [stage?.id]);

  if (!stage) return null;

  const isClaimed = user ? user.claimedReadings.includes(stage.id) : false;
  const reference = lang === 'ar' ? stage.reading.referenceAr : stage.reading.referenceEn;
  const title = lang === 'ar' ? stage.reading.titleAr : stage.reading.titleEn;

  const isBookmarked = (verseNumber: number) =>
    !!user?.favorites.some((f) => f.stageId === stage.id && f.verseNumber === verseNumber);

  const toggleSelectVerse = (verseNumber: number) => {
    setSelectedNumbers((prev) =>
      prev.includes(verseNumber) ? prev.filter((n) => n !== verseNumber) : [...prev, verseNumber]
    );
  };

  const selectedVerses: VerseLine[] = stage.reading.verses.filter((v) =>
    selectedNumbers.includes(v.number)
  );

  const handleSaveSelected = () => {
    if (!user || selectedVerses.length === 0) return;
    const updated = dataService.saveSelectedFavoriteVerses(
      user,
      selectedVerses.map((v) => ({
        stageId: stage.id,
        referenceAr: stage.reading.referenceAr,
        referenceEn: stage.reading.referenceEn,
        verseNumber: v.number,
        textAr: v.textAr,
        textEn: v.textEn,
      }))
    );
    setUser(updated);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleCopySelected = () => {
    if (selectedVerses.length === 0) return;
    const combined = selectedVerses
      .map((v) => `(${v.number}) ${lang === 'ar' ? v.textAr : v.textEn}`)
      .join('\n');
    navigator.clipboard?.writeText(`${combined}\n— ${reference}`);
    setCopiedBulk(true);
    setTimeout(() => setCopiedBulk(false), 1800);
  };

  const handleClaim = () => {
    if (!user || isClaimed) return;
    setUser(dataService.claimReading(user, stage.id));
  };

  const combinedShareText = selectedVerses
    .map((v) => (lang === 'ar' ? v.textAr : v.textEn))
    .join(' • ');
  const combinedShareRef =
    selectedVerses.length === 1
      ? `${reference} : ${selectedVerses[0].number}`
      : `${reference} (${selectedVerses.map((v) => v.number).join(', ')})`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col relative">
        {/* Top Wooden Scroll Rod */}
        <div className="skeuo-leather h-6 rounded-full mx-2 shadow-lg flex items-center justify-between px-4 border-b-2 border-[#D4AF37]/50 z-10">
          <span className="w-3 h-3 rounded-full skeuo-brass" />
          <span className="text-[11px] font-extrabold text-[#FAE084]">
            {t.readingTitle} — {t.day} {stage.dayNumber}
          </span>
          <span className="w-3 h-3 rounded-full skeuo-brass" />
        </div>

        {/* Parchment Scroll Body */}
        <div className="skeuo-parchment skeuo-stitched -my-2 px-4 sm:px-8 py-5 sm:py-6 overflow-y-auto space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#C9B596]/70 dark:border-[#4C332D]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl skeuo-maroon-panel flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5 text-[#FAE084]" />
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[#5C162E] dark:text-[#FAE084]">
                  {title}
                </h2>
                <span className="text-xs font-bold text-[#7C6055] dark:text-[#D7C3AE]">
                  {reference}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="skeuo-inset rounded-xl p-1 flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.max(15, f - 2))}
                  className="skeuo-btn skeuo-btn-parchment px-2.5 py-1 text-xs"
                >
                  <Minus className="w-3 h-3" />
                  <span>{t.fontDecrease}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFontSize((f) => Math.min(28, f + 2))}
                  className="skeuo-btn skeuo-btn-parchment px-2.5 py-1 text-xs"
                >
                  <Plus className="w-3 h-3" />
                  <span>{t.fontIncrease}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="skeuo-btn skeuo-btn-parchment w-9 h-9 rounded-xl p-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-xs font-bold text-[#7C6055] dark:text-[#D7C3AE] flex items-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#FAE084]" />
            <span>
              {lang === 'ar'
                ? 'اضغط على آية أو أكثر مما شد قلبك وأعجبك في الأصحاح لحفظها أو مشاركتها:'
                : 'Tap one or more verses that inspired you to favorite, copy, or share:'}
            </span>
          </p>

          {stage.reading.verses.length === 0 ? (
            <div className="skeuo-inset rounded-2xl p-6 text-center text-xs font-bold text-[#7C6055]">
              {lang === 'ar'
                ? 'لم يُضف نص الآيات لهذه المرحلة بعد من لوحة الإدارة.'
                : 'No verses added to this stage yet.'}
            </div>
          ) : (
            <div className="space-y-3">
              {stage.reading.verses.map((verse) => {
                const isSelected = selectedNumbers.includes(verse.number);
                const saved = isBookmarked(verse.number);
                return (
                  <div
                    key={verse.number}
                    onClick={() => toggleSelectVerse(verse.number)}
                    className={`rounded-2xl p-4 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#D4AF37]/25 ring-2 ring-[#D4AF37] shadow-md'
                        : saved
                          ? 'bg-[#5C162E]/10 ring-1 ring-[#5C162E]/35'
                          : 'skeuo-inset hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`w-7 h-7 rounded-full text-xs font-black flex items-center justify-center shrink-0 mt-1 ${
                          isSelected
                            ? 'skeuo-brass text-[#2C1A0E]'
                            : 'skeuo-wax-seal text-[#FAE084]'
                        }`}
                      >
                        {isSelected ? <Check className="w-4 h-4" /> : verse.number}
                      </span>

                      <p
                        className="font-scripture leading-loose text-[#2D1B15] dark:text-[#F5EBD9] flex-1"
                        style={{ fontSize: `${fontSize}px` }}
                      >
                        {lang === 'ar' ? verse.textAr : verse.textEn}
                      </p>

                      {saved && (
                        <Bookmark className="w-4 h-4 text-[#5C162E] dark:text-[#FAE084] fill-current shrink-0 mt-1" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tactile Bottom Multi-Verse Action Bar */}
          {selectedVerses.length > 0 && (
            <div className="sticky bottom-0 z-20 skeuo-leather skeuo-stitched rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 shadow-2xl">
              <div className="flex items-center gap-2 px-2">
                <span className="skeuo-brass px-2.5 py-0.5 rounded-full text-xs font-black text-[#2C1A0E]">
                  {selectedVerses.length}
                </span>
                <span className="text-xs font-black text-[#FAE084]">
                  {lang === 'ar' ? 'آيات مختارة' : 'verses selected'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveSelected}
                  className="skeuo-btn skeuo-btn-gold px-3 py-2 text-xs"
                >
                  {savedToast ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {savedToast
                      ? lang === 'ar'
                        ? 'تم الحفظ!'
                        : 'Saved!'
                      : lang === 'ar'
                        ? 'حفظ المختار للمفضلة'
                        : 'Save Selected'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShareModalOpen(true)}
                  className="skeuo-btn skeuo-btn-maroon px-3 py-2 text-xs"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#FAE084]" />
                  <span>{t.createShareCard}</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopySelected}
                  className="skeuo-btn skeuo-btn-parchment px-3 py-2 text-xs"
                >
                  {copiedBulk ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedBulk ? t.copied : t.copyVerse}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedNumbers([])}
                  className="skeuo-btn skeuo-btn-parchment px-2.5 py-2 text-xs"
                  title="Clear selection"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {user && (
            <div className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#C9B596]/70 dark:border-[#4C332D]">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#5A3E35] dark:text-[#D7C3AE]">
                <Coins className="w-4 h-4 text-[#D4AF37]" />
                <span>
                  +{stage.readingPoints} {t.points} & +{stage.readingTalents} {t.talentsPlural}
                </span>
              </div>

              <button
                type="button"
                disabled={isClaimed}
                onClick={handleClaim}
                className={`skeuo-btn px-5 py-2.5 text-xs sm:text-sm ${
                  isClaimed ? 'skeuo-btn-parchment' : 'skeuo-btn-gold'
                }`}
              >
                {isClaimed ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>{t.readingClaimed}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>{t.claimReadingReward}</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Bottom Wooden Scroll Rod */}
        <div className="skeuo-leather h-6 rounded-full mx-2 shadow-lg flex items-center justify-between px-4 border-t-2 border-[#D4AF37]/50 z-10">
          <span className="w-3 h-3 rounded-full skeuo-brass" />
          <span className="w-3 h-3 rounded-full skeuo-brass" />
        </div>
      </div>

      {selectedVerses.length > 0 && (
        <ShareCardModal
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          verseText={combinedShareText}
          reference={combinedShareRef}
          stageNumber={stage.id}
        />
      )}
    </div>
  );
};
