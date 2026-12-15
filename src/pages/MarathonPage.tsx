import React, { useEffect, useState } from 'react';
import { Trophy, CheckCircle2, Flame, Calendar, BookOpen } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { phase5Service, MarathonSeason, MarathonStage } from '../services/phase5Service';

export const MarathonPage: React.FC = () => {
  const { lang, authProfile } = useApp();
  const isAr = lang === 'ar';

  const [seasons, setSeasons] = useState<MarathonSeason[]>([]);
  const [activeSeason, setActiveSeason] = useState<MarathonSeason | null>(null);
  const [stages, setStages] = useState<MarathonStage[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [leaderboard, setLeaderboard] = useState<{ userId: string; name: string; totalScore: number }[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const list = await phase5Service.getSeasons();
      setSeasons(list);
      const current = list.find((s) => s.isActive) || list[0] || null;
      setActiveSeason(current);
      if (current) {
        const [st, lb] = await Promise.all([
          phase5Service.getStages(current.id),
          phase5Service.getMarathonLeaderboard(current.id),
        ]);
        setStages(st);
        setLeaderboard(lb);
        if (authProfile?.id) {
          const done = await phase5Service.getCompletedStageIds(authProfile.id, current.id);
          setCompletedIds(done);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [authProfile?.id]);

  const handleComplete = async (stage: MarathonStage) => {
    if (!authProfile?.id || !activeSeason) return;
    await phase5Service.completeStage(authProfile.id, activeSeason.id, stage.id, stage.pointsReward);
    await loadData();
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl p-6 bg-gradient-to-r from-[#5C162E] to-[#3B0C1C] text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[#D4AF37] text-sm font-semibold mb-1">
            <Trophy className="w-4 h-4" />
            <span>{isAr ? 'ماراثون الكتاب المقدس' : 'Bible Marathon'}</span>
          </div>
          <h1 className="text-2xl font-bold">
            {activeSeason ? (isAr ? activeSeason.titleAr : activeSeason.titleEn) : isAr ? 'لا يوجد موسم نشط حالياً' : 'No Active Season'}
          </h1>
          {activeSeason && (
            <p className="text-white/80 text-sm mt-1 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#D4AF37]" />
              <span>{activeSeason.startDate} → {activeSeason.endDate}</span>
            </p>
          )}
        </div>
        {seasons.length > 1 && (
          <select
            value={activeSeason?.id || ''}
            onChange={(e) => {
              const found = seasons.find((s) => s.id === e.target.value) || null;
              setActiveSeason(found);
            }}
            className="px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm"
          >
            {seasons.map((s) => (
              <option key={s.id} value={s.id} className="text-black">
                {isAr ? s.titleAr : s.titleEn}
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="text-center py-12 text-[#4A3525] dark:text-[#FAF6F0]/70">
          {isAr ? 'جاري التحميل...' : 'Loading...'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-bold text-[#5C162E] dark:text-[#D4AF37] flex items-center gap-2">
              <Flame className="w-5 h-5" />
              <span>{isAr ? 'مراحل وتحديات الموسم' : 'Season Stages & Challenges'}</span>
            </h2>
            {stages.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white/80 dark:bg-white/5 border border-[#D4AF37]/20 text-center text-sm">
                {isAr ? 'لم يتم إضافة مراحل لهذا الموسم بعد.' : 'No stages added to this season yet.'}
              </div>
            ) : (
              stages.map((st) => {
                const done = completedIds.includes(st.id);
                return (
                  <div
                    key={st.id}
                    className="p-4 rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 flex items-center justify-between gap-4 shadow-sm"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-[#5C162E]/10 text-[#5C162E] dark:bg-[#D4AF37]/20 dark:text-[#D4AF37]">
                          #{st.stageOrder} · {st.challengeType}
                        </span>
                        <span className="text-xs font-semibold text-[#D4AF37]">+{st.pointsReward} {isAr ? 'نقطة' : 'pts'}</span>
                      </div>
                      <h3 className="font-bold text-[#4A3525] dark:text-[#FAF6F0]">
                        {isAr ? st.titleAr : st.titleEn}
                      </h3>
                      {st.bookId && (
                        <p className="text-xs text-[#4A3525]/70 dark:text-[#FAF6F0]/70 flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{st.bookId} {st.chapter ? `(${st.chapter})` : ''}</span>
                        </p>
                      )}
                    </div>
                    {done ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        {isAr ? 'مكتمل' : 'Completed'}
                      </span>
                    ) : (
                      <button
                        onClick={() => handleComplete(st)}
                        disabled={!authProfile}
                        className="px-4 py-2 rounded-xl bg-[#5C162E] text-white text-xs font-bold hover:bg-[#7A1E3D] disabled:opacity-50"
                      >
                        {isAr ? 'إتمام المرحلة' : 'Complete'}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#5C162E] dark:text-[#D4AF37] flex items-center gap-2">
              <Trophy className="w-5 h-5" />
              <span>{isAr ? 'لوحة المتصدرين' : 'Leaderboard'}</span>
            </h2>
            <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-4 space-y-3">
              {leaderboard.length === 0 ? (
                <p className="text-sm text-center text-[#4A3525]/60 dark:text-[#FAF6F0]/60 py-4">
                  {isAr ? 'لا توجد نقاط مسجلة بعد' : 'No scores recorded yet'}
                </p>
              ) : (
                leaderboard.map((row, idx) => (
                  <div key={row.userId} className="flex items-center justify-between text-sm py-1.5 border-b last:border-0 border-[#D4AF37]/15">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#5C162E] text-white text-xs flex items-center justify-center font-bold">
                        {idx + 1}
                      </span>
                      <span className="font-medium text-[#4A3525] dark:text-[#FAF6F0]">{row.name}</span>
                    </div>
                    <span className="font-bold text-[#D4AF37]">{row.totalScore}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
