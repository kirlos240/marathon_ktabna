import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Crown, LogIn, Medal, Play, Shield, Sparkles } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { dataService } from '../services/dataService';

export const LandingPage: React.FC = () => {
  const { user, config, lang, t } = useApp();
  const leaderboard = dataService.getLeaderboard();
  const top3 = leaderboard.slice(0, 3);
  const logoSrc = config.customLogoUrl || '/logo.png';

  // Arrange podium visually: 2nd (left), 1st (center tall), 3rd (right)
  const podiumSlots = [
    { entry: top3[1], place: 2, height: 'h-24', medalClass: 'from-slate-100 to-slate-400 text-slate-900', label: lang === 'ar' ? 'الفضي' : '2nd' },
    { entry: top3[0], place: 1, height: 'h-32', medalClass: 'skeuo-coin text-[#2C1A0E]', label: lang === 'ar' ? 'التاج الذهبي' : '1st Crown' },
    { entry: top3[2], place: 3, height: 'h-20', medalClass: 'from-amber-600 to-amber-900 text-white', label: lang === 'ar' ? 'البرونزي' : '3rd' },
  ];

  return (
    <main className="mx-auto max-w-5xl px-3 sm:px-4 py-4 sm:py-10 space-y-6 sm:space-y-8">
      {/* HERO SHOWCASE */}
      <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-4 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
          {/* Emblem Medallion */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="relative p-2.5 sm:p-3 rounded-full skeuo-leather animate-float-slow">
              <div className="p-1.5 sm:p-2 rounded-full skeuo-brass">
                <div className="w-36 h-36 sm:w-52 sm:h-52 rounded-full overflow-hidden bg-[#F5EFE6] border-2 border-[#5C162E]/30">
                  <img src={logoSrc} alt={t.appFamily} className="w-full h-full object-cover" />
                </div>
              </div>
              <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 skeuo-wax-seal px-3.5 sm:px-4 py-1 rounded-full text-[11px] sm:text-xs font-black text-[#FAE084] whitespace-nowrap">
                {lang === 'ar' ? '43 يوماً • مزمور 119: 9' : '43 Days • Psalm 119:9'}
              </div>
            </div>
          </div>

          {/* Copy + 3D CTAs */}
          <div className="lg:col-span-7 text-center lg:text-start space-y-3.5 sm:space-y-4 pt-2 sm:pt-0">
            <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1 sm:py-1.5 rounded-full skeuo-brass text-xs font-black">
              <Sparkles className="w-4 h-4" />
              <span>{t.appFamily}</span>
            </div>

            <h1 className="text-2xl sm:text-5xl font-black text-[#5C162E] dark:text-[#FAE084] skeuo-emboss-light">
              {t.appName}
            </h1>

            <p className="text-base sm:text-xl font-extrabold text-[#3E2723] dark:text-[#F5EBD9]">
              {t.heroSubtitle}
            </p>

            <p className="text-xs sm:text-base text-[#5A3E35] dark:text-[#D7C3AE] leading-relaxed">
              {t.heroDesc}
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 sm:gap-3 pt-2">
              {user ? (
                <Link to="/map" className="skeuo-btn skeuo-btn-maroon w-full sm:w-auto px-7 py-3.5 text-[15px]">
                  <Compass className="w-5 h-5 text-[#FAE084]" />
                  <span>{t.ctaContinue}</span>
                </Link>
              ) : (
                <>
                  <Link
                    to="/auth?mode=signup"
                    className="skeuo-btn skeuo-btn-maroon w-full sm:w-auto px-7 py-3.5 text-[15px]"
                  >
                    <Play className="w-4 h-4 fill-current text-[#FAE084]" />
                    <span>{t.ctaStart}</span>
                  </Link>
                  <Link
                    to="/auth?mode=login"
                    className="skeuo-btn skeuo-btn-gold flex-1 sm:flex-none px-5 sm:px-6 py-3 sm:py-3.5 text-[14px]"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{t.ctaLogin}</span>
                  </Link>
                </>
              )}

              <Link to="/admin" className="skeuo-btn skeuo-btn-wood flex-1 sm:flex-none px-4 sm:px-5 py-3 sm:py-3.5 text-[13px]">
                <Shield className="w-4 h-4 text-[#D4AF37]" />
                <span>{t.ctaAdmin}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* TOP 3 PODIUM PREVIEW */}
      <section className="skeuo-leather skeuo-stitched rounded-[2rem] p-4 sm:p-8 text-center space-y-5 sm:space-y-6">
        <div className="flex items-center justify-center gap-2">
          <Crown className="w-5 h-5 sm:w-6 sm:h-6 text-[#FAE084] shrink-0" />
          <h2 className="text-base sm:text-2xl font-black text-[#FAE084]">
            {lang === 'ar' ? 'منصة التتويج — أبطال الماراثون' : 'Top 3 Podium — Marathon Champions'}
          </h2>
        </div>

        {top3.length === 0 ? (
          <div className="rounded-2xl bg-black/25 border border-[#D4AF37]/30 p-6 text-xs sm:text-sm font-bold text-[#E8DCC8] max-w-lg mx-auto">
            {lang === 'ar'
              ? 'منصة التتويج في انتظار أوائل المتسابقين — سجّل الآن وابدأ الماراثون!'
              : 'The podium awaits our first marathon champions — sign up and start the race!'}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:gap-6 items-end max-w-2xl mx-auto pt-2 sm:pt-4">
            {podiumSlots.map(({ entry, place, height, medalClass, label }) => (
              <div key={place} className="flex flex-col items-center min-w-0">
                {entry && (
                  <div className="mb-2 sm:mb-3 space-y-1 max-w-full">
                    <div
                      className={`w-10 h-10 sm:w-14 sm:h-14 rounded-full mx-auto flex items-center justify-center font-black bg-gradient-to-b ${medalClass} shadow-lg`}
                    >
                      {place === 1 ? <Crown className="w-5 h-5 sm:w-6 sm:h-6" /> : <Medal className="w-4 h-4 sm:w-5 sm:h-5" />}
                    </div>
                    <div className="text-[11px] sm:text-sm font-black text-[#FFF7E6] truncate max-w-[85px] sm:max-w-[125px] mx-auto">
                      {entry.name}
                    </div>
                    <div className="text-[10px] sm:text-[11px] font-extrabold text-[#FAE084]">
                      {entry.points.toLocaleString()} {t.points}
                    </div>
                  </div>
                )}

                <div
                  className={`w-full ${height} rounded-t-2xl flex flex-col items-center justify-center p-2 ${
                    place === 1
                      ? 'skeuo-brass text-[#2C1A0E]'
                      : 'skeuo-maroon-panel border-t-2 border-[#D4AF37]/60'
                  }`}
                >
                  <span className="text-xl sm:text-2xl font-black">#{place}</span>
                  <span className="text-[10px] font-extrabold opacity-90">{label}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
};
