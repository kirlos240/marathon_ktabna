import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Compass,
  Crown,
  Eye,
  Flame,
  Lock,
  MessageCircle,
  MessageSquare,
  Play,
  ShieldAlert,
  Sparkles,
  Star,
} from 'lucide-react';
import { DailyReadingModal } from '../components/DailyReadingModal';
import { StageCardModal } from '../components/StageCardModal';
import { useApp } from '../contexts/AppContext';
import { Stage } from '../types/models';
import {
  getCountdownToStage,
  getScheduledDateStr,
  isStageUnlockedBySchedule,
} from '../utils/dateEngine';

export const MapPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    config,
    stages,
    lang,
    t,
    previewUnlockAll,
    setPreviewUnlockAll,
    setTasksModalOpen,
    setMessageModalOpen,
    setTeamChatModalOpen,
    setFinaleModalOpen,
  } = useApp();

  const [selectedStage, setSelectedStage] = useState<Stage | null>(null);
  const [readingStage, setReadingStage] = useState<Stage | null>(null);
  const [lockedToast, setLockedToast] = useState<string | null>(null);
  const [, setTick] = useState(0);

  // Live 1-second tick for locked stage countdown timers
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (location.hash === '#stages-map') {
      document.getElementById('stages-map')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (location.pathname === '/map' && !location.hash) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location.pathname, location.hash]);

  if (!user) {
    return <Navigate to="/auth?mode=login" replace />;
  }

  const completedCount = Object.keys(user.completedStages).length;
  const stage43Done = !!user.completedStages[43];

  const isStageOpen = (stage: Stage) =>
    isStageUnlockedBySchedule({
      startDateStr: config.marathonStartDate,
      stageNumber: stage.id,
      visibilityMode: stage.visibilityMode,
      unlockAllOverride: config.unlockAllOverride,
      previewUnlockAll,
    });

  // Determine Current Day Card stage: highest unlocked uncompleted stage, or user.currentStage
  const unlockedStages = stages.filter(isStageOpen);
  const activeStage =
    unlockedStages.find((s) => !user.completedStages[s.id]) ||
    unlockedStages[unlockedStages.length - 1] ||
    stages[0];

  if (!activeStage) {
    return (
      <main className="mx-auto max-w-3xl px-3 sm:px-4 pt-6 pb-28">
        <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-6 sm:p-10 text-center space-y-5">
          <div className="w-16 h-16 rounded-full skeuo-maroon-panel flex items-center justify-center mx-auto">
            <Compass className="w-8 h-8 text-[#FAE084]" />
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#5C162E] dark:text-[#FAE084]">
            {lang === 'ar' ? 'الماراثون جاهز للانطلاق قريباً!' : 'Marathon Ready to Launch Soon!'}
          </h1>
          <p className="text-xs sm:text-sm text-[#5A3E35] dark:text-[#D7C3AE] max-w-md mx-auto leading-relaxed">
            {lang === 'ar'
              ? 'لم يقم الأدمن بإضافة المراحل والأصحاحات بعد. بمجرد إضافة المراحل ستظهر هنا على خريطة الرحلة.'
              : 'No stages have been added by the Admin yet. Once added, they will appear on your journey map.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setTasksModalOpen(true)}
              className="skeuo-btn skeuo-btn-gold px-4 py-2.5 text-xs"
            >
              <ClipboardList className="w-4 h-4" />
              <span>{t.tasksBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setMessageModalOpen(true)}
              className="skeuo-btn skeuo-btn-maroon px-4 py-2.5 text-xs"
            >
              <MessageSquare className="w-4 h-4 text-[#FAE084]" />
              <span>{t.messageAdminBtn}</span>
            </button>
          </div>
        </section>
      </main>
    );
  }

  const handleStationClick = (stage: Stage) => {
    if (!isStageOpen(stage)) {
      const cd = getCountdownToStage(config.marathonStartDate, stage.id);
      const sched = getScheduledDateStr(config.marathonStartDate, stage.id);
      setLockedToast(
        lang === 'ar'
          ? `تفتح المرحلة ${stage.dayNumber} بتاريخ ${sched} (${cd.days}ي ${cd.hours}س ${cd.minutes}د)`
          : `Stage ${stage.dayNumber} opens on ${sched} (${cd.days}d ${cd.hours}h ${cd.minutes}m)`
      );
      setTimeout(() => setLockedToast(null), 3000);
      return;
    }
    setSelectedStage(stage);
  };

  return (
    <main className="mx-auto max-w-4xl px-2.5 sm:px-4 pt-3 sm:pt-4 pb-28 space-y-5 sm:space-y-6">
      {/* CURRENT DAY HERO CARD (ادخل المرحلة + اقرأ إصحاح اليوم + Streak Flame) */}
      <section className="skeuo-maroon-panel skeuo-stitched rounded-[2rem] p-4 sm:p-7 space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-11 h-11 rounded-2xl skeuo-brass flex items-center justify-center shrink-0">
              <Compass className="w-6 h-6 text-[#2C1A0E]" />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase text-[#FAE084]/90">
                {t.currentDayCardTitle} • {t.day} {activeStage.dayNumber}/{stages.length}
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-[#FFF7E6]">
                {lang === 'ar' ? activeStage.titleAr : activeStage.titleEn}
              </h1>
            </div>
          </div>

          {/* Streak Flame Badge */}
          <div className="skeuo-brass px-3.5 py-2 rounded-2xl flex items-center gap-2 text-[#2C1A0E]">
            <Flame className="w-5 h-5 text-[#5C162E] fill-[#5C162E]" />
            <div className="leading-tight">
              <div className="text-xs font-black">
                {user.dailyStreak} {lang === 'ar' ? 'أيام' : 'days'}
              </div>
              <div className="text-[10px] font-bold">
                +{Math.min(user.dailyStreak * 5, 40)}% {t.dailyStreakLabel}
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#F5EBD9]/90 leading-relaxed">
          {lang === 'ar' ? activeStage.storyAr : activeStage.storyEn}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => navigate(`/stage/${activeStage.id}`)}
            className="skeuo-btn skeuo-btn-gold py-3.5 px-5 text-sm sm:text-base"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>{t.enterStageBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setReadingStage(activeStage)}
            className="skeuo-btn skeuo-btn-parchment py-3.5 px-5 text-sm sm:text-base"
          >
            <BookOpen className="w-4 h-4 text-[#5C162E] dark:text-[#FAE084]" />
            <span>{t.readChapterBtn}</span>
          </button>
        </div>

        {/* Utility Action Pills + Preview Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-white/15">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTasksModalOpen(true)}
              className="skeuo-btn skeuo-btn-wood px-3.5 py-2 text-xs"
            >
              <ClipboardList className="w-3.5 h-3.5 text-[#FAE084]" />
              <span>{t.tasksBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setTeamChatModalOpen(true)}
              className="skeuo-btn skeuo-btn-wood px-3.5 py-2 text-xs"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#FAE084]" />
              <span>{t.teamChatBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setMessageModalOpen(true)}
              className="skeuo-btn skeuo-btn-wood px-3.5 py-2 text-xs"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#FAE084]" />
              <span>{t.messageAdminBtn}</span>
            </button>

            {(stage43Done || previewUnlockAll) && (
              <button
                type="button"
                onClick={() => setFinaleModalOpen(true)}
                className="skeuo-btn skeuo-btn-gold px-3.5 py-2 text-xs"
              >
                <Award className="w-3.5 h-3.5" />
                <span>{t.finaleHubBtn}</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setPreviewUnlockAll(!previewUnlockAll)}
            className={`skeuo-btn px-3 py-1.5 text-[11px] ${
              previewUnlockAll ? 'skeuo-btn-gold' : 'skeuo-btn-wood'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{t.previewUnlockAll}</span>
          </button>
        </div>
      </section>

      {lockedToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md justify-center text-center skeuo-maroon-panel px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-extrabold text-[#FAE084]">
          <Lock className="w-4 h-4 shrink-0" />
          <span>{lockedToast}</span>
        </div>
      )}

      {/* WINDING 43-STAGE VERTICAL MAP */}
      <section id="stages-map" className="skeuo-leather skeuo-stitched rounded-[2rem] p-4 sm:p-8 relative overflow-hidden scroll-mt-20">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
          <h2 className="text-lg sm:text-xl font-black text-[#FAE084] flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            <span>{t.mapTitle}</span>
          </h2>
          <span className="skeuo-brass px-3 py-1 rounded-full text-xs font-black">
            {completedCount} / {stages.length} {t.completedStages}
          </span>
        </div>

        {/* Vertical Serpentine Portal Path */}
        <div className="relative max-w-xl mx-auto py-2 space-y-5">
          {/* Center vertical carved spine */}
          <div className="absolute top-6 bottom-6 left-1/2 -translate-x-1/2 w-2.5 rounded-full bg-[#1d0f0d] border border-[#754e45]/50 shadow-inner" />

          {stages.map((stage, idx) => {
            const open = isStageOpen(stage);
            const completion = user.completedStages[stage.id];
            const isCompleted = !!completion;
            const isCurrent = stage.id === activeStage.id;
            const isFinale = stage.id === 43;
            const cd = !open ? getCountdownToStage(config.marathonStartDate, stage.id) : null;
            const schedDate = getScheduledDateStr(config.marathonStartDate, stage.id);

            // Alternate winding offset left / center / right
            const offsetClass =
              idx % 4 === 1
                ? 'sm:translate-x-16'
                : idx % 4 === 3
                  ? 'sm:-translate-x-16'
                  : '';

            return (
              <div
                key={stage.id}
                className={`relative z-10 flex items-center justify-center transition-transform ${offsetClass}`}
              >
                  <button
                  type="button"
                  onClick={() => handleStationClick(stage)}
                  className={`w-full max-w-sm rounded-3xl p-2.5 sm:p-3.5 flex items-center justify-between gap-2 sm:gap-3 transition-all cursor-pointer ${
                    !open
                      ? 'bg-[#221411]/95 border border-[#4c332d] text-[#9b8278] opacity-85'
                      : isCurrent
                        ? 'skeuo-brass animate-pulse-brass text-[#2C1A0E] scale-[1.02]'
                        : isCompleted
                          ? 'skeuo-maroon-panel ring-2 ring-[#D4AF37] text-[#FFF7E6]'
                          : 'skeuo-parchment text-[#3E2723] dark:text-[#F5EBD9] hover:scale-[1.01]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    {/* Glowing Portal Medallion */}
                    <div
                      className={`w-11 h-11 sm:w-13 sm:h-13 rounded-full flex flex-col items-center justify-center shrink-0 font-black ${
                        !open
                          ? 'bg-[#170d0b] border border-[#5a433d] text-[#8d746a]'
                          : isFinale
                            ? 'skeuo-coin text-[#2C1A0E]'
                            : stage.isBoss
                              ? 'skeuo-wax-seal text-[#FAE084]'
                              : isCompleted
                                ? 'skeuo-brass text-[#2C1A0E]'
                                : 'skeuo-maroon-panel text-[#FAE084]'
                      }`}
                    >
                      {!open ? (
                        <Lock className="w-4 h-4" />
                      ) : isFinale ? (
                        <Crown className="w-5 h-5" />
                      ) : stage.isBoss ? (
                        <ShieldAlert className="w-5 h-5" />
                      ) : (
                        <span className="text-sm sm:text-base leading-none">{stage.dayNumber}</span>
                      )}
                      {open && !isFinale && !stage.isBoss && (
                        <span className="text-[8px] opacity-85">{t.day}</span>
                      )}
                    </div>

                    <div className="text-start min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs sm:text-sm font-black truncate max-w-full">
                          {lang === 'ar' ? stage.titleAr : stage.titleEn}
                        </span>
                        {stage.isBoss && (
                          <span className="px-1.5 py-0.5 rounded-md bg-black/25 text-[9px] font-black text-[#FAE084]">
                            BOSS
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] sm:text-[11px] opacity-80 truncate">
                        {lang === 'ar' ? stage.reading.referenceAr : stage.reading.referenceEn} •{' '}
                        {schedDate}
                      </div>
                    </div>
                  </div>

                  {/* Right Status: Countdown Timer or Score */}
                  <div className="shrink-0 text-end">
                    {!open && cd ? (
                      <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-extrabold bg-black/40 px-2 sm:px-2.5 py-1 sm:py-1.5 rounded-xl text-[#D4AF37]">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span dir="ltr">
                          {cd.days}d {String(cd.hours).padStart(2, '0')}:
                          {String(cd.minutes).padStart(2, '0')}
                        </span>
                      </div>
                    ) : isCompleted && completion ? (
                      <div className="flex flex-col items-end">
                        <span className="inline-flex items-center gap-1 text-xs font-black text-[#FAE084]">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          {completion.percentage}%
                        </span>
                        <span className="text-[10px] opacity-80 flex items-center gap-0.5">
                          <Star className="w-2.5 h-2.5 fill-current text-[#D4AF37]" />
                          {completion.pointsEarned}
                        </span>
                      </div>
                    ) : (
                      <span className="px-2.5 py-1 rounded-xl bg-black/15 text-[10px] font-black">
                        {t.day} {stage.dayNumber}
                      </span>
                    )}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      <StageCardModal
        stage={selectedStage}
        onClose={() => setSelectedStage(null)}
        onOpenReading={(st) => {
          setSelectedStage(null);
          setReadingStage(st);
        }}
      />

      <DailyReadingModal stage={readingStage} onClose={() => setReadingStage(null)} />
    </main>
  );
};
