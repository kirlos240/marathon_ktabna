import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Crown, Play, ShieldAlert, Trophy, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { Stage } from '../types/models';

interface StageCardModalProps {
  stage: Stage | null;
  onClose: () => void;
  onOpenReading: (stage: Stage) => void;
}

export const StageCardModal: React.FC<StageCardModalProps> = ({
  stage,
  onClose,
  onOpenReading,
}) => {
  const { user, lang, t } = useApp();
  const navigate = useNavigate();

  if (!stage) return null;

  const completion = user?.completedStages[stage.id];
  const isFinale = stage.id === 43;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs">
      <div className="skeuo-parchment skeuo-stitched w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-[2rem] p-5 sm:p-6 relative">
        <div className="flex justify-end -mb-4">
          <button
            type="button"
            onClick={onClose}
            className="skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-full p-0 relative z-10"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Station Medallion Header */}
        <div className="flex flex-col items-center text-center mb-5">
          <div
            className={`w-16 h-16 rounded-full flex items-center justify-center text-xl font-black mb-3 ${
              stage.isBoss || isFinale
                ? 'skeuo-brass text-[#2C1A0E]'
                : 'skeuo-wax-seal text-[#FAE084]'
            }`}
          >
            {isFinale ? <Crown className="w-7 h-7" /> : stage.dayNumber}
          </div>

          {(stage.isBoss || isFinale) && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full skeuo-maroon-panel text-[11px] font-black text-[#FAE084] mb-2">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>
                {isFinale
                  ? t.finaleLabel
                  : lang === 'ar'
                    ? stage.bossTitleAr
                    : stage.bossTitleEn}
              </span>
            </span>
          )}

          <h2 className="text-xl font-black text-[#5C162E] dark:text-[#FAE084] skeuo-emboss-light">
            {lang === 'ar' ? stage.titleAr : stage.titleEn}
          </h2>
          <p className="text-xs font-bold text-[#7C6055] dark:text-[#D7C3AE] mt-1">
            {lang === 'ar' ? stage.themeAr : stage.themeEn} •{' '}
            {lang === 'ar' ? stage.reading.referenceAr : stage.reading.referenceEn}
          </p>
        </div>

        {/* Status & Best Score Inset Plaque */}
        <div className="skeuo-inset rounded-2xl p-4 mb-6 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#7C6055] dark:text-[#D7C3AE]">
              {lang === 'ar' ? 'أفضل نتيجة:' : 'Best Score:'}
            </span>
            <span className="font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-[#D4AF37]" />
              {completion
                ? `${completion.percentage}% (${completion.pointsEarned} ${t.points})`
                : lang === 'ar'
                  ? 'لم تُلعب بعد'
                  : 'Not played yet'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-bold text-[#7C6055] dark:text-[#D7C3AE]">
              {lang === 'ar' ? 'شاهد المرحلة:' : 'Stage Witness:'}
            </span>
            <span className="font-extrabold text-[#3E2723] dark:text-[#F5EBD9]">
              {lang === 'ar' ? stage.witness.nameAr : stage.witness.nameEn}
            </span>
          </div>
        </div>

        {/* Two Main Tactile Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onOpenReading(stage)}
            className="skeuo-btn skeuo-btn-gold py-3.5 px-4 text-[14px]"
          >
            <BookOpen className="w-4 h-4" />
            <span>{t.readChapterBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              navigate(`/stage/${stage.id}`);
            }}
            className="skeuo-btn skeuo-btn-maroon py-3.5 px-4 text-[14px]"
          >
            <Play className="w-4 h-4 fill-current text-[#FAE084]" />
            <span>{t.enterStageBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
