import React, { useEffect, useState } from 'react';
import { User, Flame, Snowflake, Compass } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { phase5Service, UserStreak, CoachingPath } from '../services/phase5Service';

export const ProfilePage: React.FC = () => {
  const { lang, authProfile } = useApp();
  const isAr = lang === 'ar';

  const [streak, setStreak] = useState<UserStreak | null>(null);
  const [paths, setPaths] = useState<CoachingPath[]>([]);

  useEffect(() => {
    if (authProfile?.id) {
      phase5Service.getUserStreak(authProfile.id).then(setStreak);
    }
    phase5Service.getCoachingPaths().then(setPaths);
  }, [authProfile?.id]);

  const handleFreeze = async () => {
    if (!authProfile?.id) return;
    await phase5Service.useStreakFreeze(authProfile.id);
    const updated = await phase5Service.getUserStreak(authProfile.id);
    setStreak(updated);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="rounded-2xl p-6 bg-gradient-to-r from-[#5C162E] to-[#3B0C1C] text-white shadow-lg flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center">
          <User className="w-8 h-8 text-[#D4AF37]" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">{authProfile?.fullName || (isAr ? 'عضو العيلة' : 'Family Member')}</h1>
          <p className="text-white/80 text-sm">{authProfile?.email}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3">
          <h2 className="font-bold text-[#5C162E] dark:text-[#D4AF37] flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500" />
            <span>{isAr ? 'الاستمرارية اليومية (Streak)' : 'Daily Streak'}</span>
          </h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-3xl font-black text-[#5C162E] dark:text-[#D4AF37]">{streak?.currentStreak || 0} {isAr ? 'يوم' : 'days'}</p>
              <p className="text-xs text-[#4A3525]/70 dark:text-[#FAF6F0]/70">
                {isAr ? `أطول سلسلة: ${streak?.longestStreak || 0} يوم` : `Longest: ${streak?.longestStreak || 0} days`}
              </p>
            </div>
            <button
              onClick={handleFreeze}
              disabled={!streak || streak.freezeCount <= 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/15 text-sky-700 dark:text-sky-300 text-xs font-bold disabled:opacity-40"
            >
              <Snowflake className="w-4 h-4" />
              <span>{isAr ? `تجميد (${streak?.freezeCount ?? 0})` : `Freeze (${streak?.freezeCount ?? 0})`}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 dark:bg-white/5 border border-[#D4AF37]/25 p-5 space-y-3">
          <h2 className="font-bold text-[#5C162E] dark:text-[#D4AF37] flex items-center gap-2">
            <Compass className="w-5 h-5" />
            <span>{isAr ? 'مسارات النمو الشخصي' : 'Coaching & Growth Paths'}</span>
          </h2>
          {paths.length === 0 ? (
            <p className="text-sm text-[#4A3525]/70 dark:text-[#FAF6F0]/70">{isAr ? 'لا توجد مسارات مضافة بعد.' : 'No coaching paths yet.'}</p>
          ) : (
            <div className="space-y-2">
              {paths.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-[#FAF6F0] dark:bg-white/5 border border-[#D4AF37]/15">
                  <p className="font-bold text-sm text-[#4A3525] dark:text-[#FAF6F0]">{isAr ? p.titleAr : p.titleEn}</p>
                  <p className="text-xs text-[#4A3525]/70 dark:text-[#FAF6F0]/70">{isAr ? p.descriptionAr : p.descriptionEn}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
