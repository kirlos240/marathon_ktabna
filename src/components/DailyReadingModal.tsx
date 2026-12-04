import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  Coins,
  Copy,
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
  const [selectedVerse, setSelectedVerse] = useState<VerseLine | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  if (!stage) return null;

  const isClaimed = user ? user.claimedReadings.includes(stage.id) : false;
  const reference = lang === 'ar' ? stage.reading.referenceAr : stage.reading.referenceEn;
  const title = lang === 'ar' ? stage.reading.titleAr : stage.reading.titleEn;

  const isBookmarked = (verseNumber: number) =>
    !!user?.favorites.some((f) => f.stageId === stage.id && f.verseNumber === verseNumber);

  const handleBookmark = (v: VerseLine) => {
    if (!user) return;
    const updated = dataService.toggleFavoriteVerse(user, {
      stageId: stage.id,
      referenceAr: stage.reading.referenceAr,
      referenceEn: stage.reading.referenceEn,
      verseNumber: v.number,
      textAr: v.textAr,
      textEn: v.textEn,
    });
    setUser(updated);
  };

  const handleCopy = (v: VerseLine) => {
    const txt = `${lang === 'ar' ? v.textAr : v.textEn} (${reference}:${v.number})`;
    navigator.clipboard?.writeText(txt);
    setCopiedId(v.number);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleClaim = () => {
    if (!user || isClaimed) return;
    setUser(dataService.claimReading(user, stage.id));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col relative">
        {/* Top Wooden Scroll Rod */}
        <div className="skeuo-leather h-6 rounded-full mx-2 shadow-lg flex items-center justify-between px-4 border-b-2 border-[#D4AF37]/50 z-10">
          <span className="w-3 h-3 rounded-full skeuo-brass" />
          <span className="text-[11px] font-extrabold text-[#FAE084]">
            {t.readingTitle} — {t.day} {stage.dayNumber}
          </span>
          <span className="w-3 h-3 rounded-full skeuo-brass" />
        </div>

        {/* Parchment Scroll Body */}
        <div className="skeuo-parchment skeuo-stitched -my-2 px-5 sm:px-8 py-6 overflow-y-auto space-y-4">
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
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{t.selectVerseHint}</span>
          </p>

          <div className="space-y-3">
            {stage.reading.verses.map((verse) => {
              const isSelected = selectedVerse?.number === verse.number;
              return (
                <div
                  key={verse.number}
                  onClick={() => setSelectedVerse(isSelected ? null : verse)}
                  className={`rounded-2xl p-4 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#D4AF37]/20 ring-2 ring-[#D4AF37] shadow-md'
                      : 'skeuo-inset hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full skeuo-wax-seal text-[#FAE084] text-xs font-black flex items-center justify-center shrink-0 mt-1">
                      {verse.number}
                    </span>
                    <p
                      className="font-scripture leading-loose text-[#2D1B15] dark:text-[#F5EBD9] flex-1"
                      style={{ fontSize: `${fontSize}px` }}
                    >
                      {lang === 'ar' ? verse.textAr : verse.textEn}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tactile Bottom Action Bar when a verse is selected */}
          {selectedVerse && (
            <div className="sticky bottom-0 z-20 skeuo-leather skeuo-stitched rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 shadow-2xl">
              <span className="text-xs font-black text-[#FAE084] px-2">
                {reference} : {selectedVerse.number}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleBookmark(selectedVerse)}
                  className={`skeuo-btn px-3 py-2 text-xs ${
                    isBookmarked(selectedVerse.number) ? 'skeuo-btn-gold' : 'skeuo-btn-parchment'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${isBookmarked(selectedVerse.number) ? 'fill-current' : ''}`}
                  />
                  <span>
                    {isBookmarked(selectedVerse.number) ? t.bookmarked : t.bookmarkVerse}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShareModalOpen(true)}
                  className="skeuo-btn skeuo-btn-gold px-3 py-2 text-xs"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{t.createShareCard}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopy(selectedVerse)}
                  className="skeuo-btn skeuo-btn-parchment px-3 py-2 text-xs"
                >
                  {copiedId === selectedVerse.number ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedId === selectedVerse.number ? t.copied : t.copyVerse}</span>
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

      {selectedVerse && (
        <ShareCardModal
          isOpen={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          verseText={lang === 'ar' ? selectedVerse.textAr : selectedVerse.textEn}
          reference={`${reference} : ${selectedVerse.number}`}
          stageNumber={stage.id}
        />
      )}
    </div>
  );
};
