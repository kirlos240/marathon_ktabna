import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  Award,
  Bookmark,
  Check,
  Copy,
  Flame,
  Lock,
  Share2,
  Shield,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { ShareCardModal } from '../components/ShareCardModal';
import { WarriorRadarChart } from '../components/WarriorRadarChart';
import { useApp } from '../contexts/AppContext';
import { getRankForStages } from '../data/mockData';
import { dataService } from '../services/dataService';
import { FavoriteVerse } from '../types/models';

export const StatusPage: React.FC = () => {
  const { user, config, stages, lang, t, setFinaleModalOpen } = useApp();
  const [activeTab, setActiveTab] = useState<'overview' | 'witnesses' | 'favorites'>('overview');
  const [shareFav, setShareFav] = useState<FavoriteVerse | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!user) return <Navigate to="/auth?mode=login" replace />;

  const completedCount = Object.keys(user.completedStages).length;
  const currentRank = getRankForStages(completedCount, config.ranks, lang);
  const sortedRanks = [...config.ranks].sort((a, b) => a.minStages - b.minStages);
  const nextRank = sortedRanks.find((r) => r.minStages > completedCount);
  const rankProgress = nextRank
    ? Math.min(
        100,
        Math.round(
          ((completedCount - currentRank.minStages) /
            Math.max(1, nextRank.minStages - currentRank.minStages)) *
            100
        )
      )
    : 100;

  const teams = dataService.getTeams();
  const userTeam = teams.find((tm) => tm.id === user.teamId);

  return (
    <main className="mx-auto max-w-5xl px-2.5 sm:px-4 pt-4 sm:pt-5 pb-28 space-y-5 sm:space-y-6">
      {/* Warrior Avatar + Rank & Level Progress Bar */}
      <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full skeuo-maroon-panel ring-4 ring-[#D4AF37] flex items-center justify-center relative shrink-0">
              <UserIcon className="w-10 h-10 text-[#FAE084]" />
              <span className="absolute -bottom-2 px-2.5 py-0.5 rounded-full skeuo-brass text-[10px] font-black">
                Lv.{currentRank.tier}
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-black text-[#5C162E] dark:text-[#FAE084]">
                  {user.name}
                </h1>
                <span className="skeuo-brass px-2.5 py-0.5 rounded-lg text-xs font-black" dir="ltr">
                  {user.playerCode}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-extrabold text-[#3E2723] dark:text-[#F5EBD9]">
                <span>{lang === 'ar' ? currentRank.nameAr : currentRank.nameEn}</span>
                {userTeam && (
                  <>
                    <span>•</span>
                    <span>{lang === 'ar' ? userTeam.nameAr : userTeam.nameEn}</span>
                  </>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#7C6055] dark:text-[#D7C3AE] mt-1">
                <span>
                  {completedCount}/{Math.max(stages.length, 43)} {t.completedStages}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-amber-600 dark:text-[#FAE084]">
                  <Flame className="w-3.5 h-3.5 fill-current" />
                  {user.dailyStreak}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFinaleModalOpen(true)}
            className="skeuo-btn skeuo-btn-gold px-5 py-3 text-xs sm:text-sm"
          >
            <Award className="w-4 h-4" />
            <span>{t.finaleHubBtn}</span>
          </button>
        </div>

        {/* Rank Ladder Progress Bar */}
        <div className="skeuo-inset rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? currentRank.nameAr : currentRank.nameEn}
            </span>
            {nextRank ? (
              <span className="text-[#7C6055] dark:text-[#D7C3AE]">
                {lang === 'ar' ? 'الرتبة التالية:' : 'Next Rank:'}{' '}
                {lang === 'ar' ? nextRank.nameAr : nextRank.nameEn} ({completedCount}/
                {nextRank.minStages})
              </span>
            ) : (
              <span className="text-[#D4AF37]">MAX RANK</span>
            )}
          </div>
          <div className="h-3 rounded-full bg-black/15 dark:bg-black/50 overflow-hidden">
            <div className="h-full skeuo-brass transition-all" style={{ width: `${rankProgress}%` }} />
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="skeuo-inset rounded-2xl p-1 sm:p-1.5 grid grid-cols-3 gap-1 sm:gap-1.5">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`py-2 sm:py-2.5 px-1 rounded-xl text-[11px] sm:text-sm font-extrabold cursor-pointer truncate ${
            activeTab === 'overview'
              ? 'skeuo-btn-maroon text-white'
              : 'text-[#5A3E35] dark:text-[#D7C3AE]'
          }`}
        >
          {t.radarTitle}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('witnesses')}
          className={`py-2 sm:py-2.5 px-1 rounded-xl text-[11px] sm:text-sm font-extrabold cursor-pointer truncate ${
            activeTab === 'witnesses'
              ? 'skeuo-btn-maroon text-white'
              : 'text-[#5A3E35] dark:text-[#D7C3AE]'
          }`}
        >
          {t.witnessesSection} ({user.unlockedWitnesses.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('favorites')}
          className={`py-2 sm:py-2.5 px-1 rounded-xl text-[11px] sm:text-sm font-extrabold cursor-pointer truncate ${
            activeTab === 'favorites'
              ? 'skeuo-btn-maroon text-white'
              : 'text-[#5A3E35] dark:text-[#D7C3AE]'
          }`}
        >
          {t.favoritesSection} ({user.favorites.length})
        </button>
      </div>

      {/* 4-AXIS RADAR / DIAMOND STAT CHART */}
      {activeTab === 'overview' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="skeuo-parchment skeuo-stitched rounded-3xl p-6 flex flex-col items-center justify-center">
            <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] mb-3 flex items-center gap-2">
              <Shield className="w-5 h-5" />
              <span>{t.radarTitle}</span>
            </h2>
            <WarriorRadarChart stats={user.warriorStats} labels={config.statLabels} lang={lang} />
          </div>

          <div className="skeuo-leather skeuo-stitched rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-black text-[#FAE084]">
              {lang === 'ar' ? 'الحقيبة والدروع المجهزة' : 'Equipped Protective Gear'}
            </h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {[
                {
                  name: lang === 'ar' ? 'ترس الإيمان' : 'Shield of Faith',
                  count: user.inventory.shieldOfFaithItem || 0,
                },
                {
                  name: lang === 'ar' ? 'خوذة الخلاص' : 'Helmet of Salvation',
                  count: user.inventory.helmetOfSalvationItem || 0,
                },
                {
                  name: lang === 'ar' ? 'حافظ الاستمرارية' : 'Streak Protector',
                  count: user.inventory.streakProtector || 0,
                },
                {
                  name: lang === 'ar' ? 'ساعة التجميد' : 'Time Freeze',
                  count: user.inventory.timeFreeze || 0,
                },
              ].map((g, i) => (
                <div key={i} className="rounded-2xl bg-black/30 border border-[#D4AF37]/30 p-3">
                  <div className="font-bold text-[#E8DCC8]">{g.name}</div>
                  <div className="text-lg font-black text-[#FAE084] mt-1">×{g.count}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CLOUD OF WITNESSES */}
      {activeTab === 'witnesses' && (
        <section className="space-y-4">
          <div className="skeuo-parchment rounded-2xl px-4 py-3 text-xs font-bold text-[#5A3E35] dark:text-[#D7C3AE] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#D4AF37]" />
            <span>{t.witnessesHint}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {stages.map((st) => {
              const unlocked = user.unlockedWitnesses.includes(st.id);
              return (
                <div
                  key={st.witness.id}
                  className={`rounded-3xl p-5 transition-all ${
                    unlocked
                      ? 'skeuo-parchment skeuo-stitched ring-2 ring-[#D4AF37]/70'
                      : 'skeuo-inset opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                        unlocked
                          ? 'skeuo-brass text-[#2C1A0E] shadow-[0_0_16px_rgba(212,175,55,0.65)]'
                          : 'bg-stone-800/60 text-stone-500'
                      }`}
                    >
                      {unlocked ? <Sparkles className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                    </div>
                    <span className="text-[11px] font-black text-[#7C6055]">
                      {t.stage} {st.dayNumber}
                    </span>
                  </div>

                  {unlocked ? (
                    <>
                      <h3 className="font-black text-base text-[#5C162E] dark:text-[#FAE084]">
                        {lang === 'ar' ? st.witness.nameAr : st.witness.nameEn}
                      </h3>
                      <p className="text-xs font-bold text-[#7C6055] dark:text-[#D7C3AE] mb-2">
                        {lang === 'ar' ? st.witness.titleAr : st.witness.titleEn}
                      </p>
                      <p className="font-scripture text-xs italic text-[#2D1B15] dark:text-[#F5EBD9]">
                        «{lang === 'ar' ? st.witness.quoteAr : st.witness.quoteEn}»
                      </p>
                    </>
                  ) : (
                    <div>
                      <h3 className="font-extrabold text-sm text-[#5A3E35] dark:text-[#A68C7D]">
                        {lang === 'ar' ? 'ظل شاهد مقفل' : 'Locked Witness Silhouette'}
                      </h3>
                      <p className="text-[11px] text-[#7C6055] dark:text-[#A68C7D]">
                        {lang === 'ar'
                          ? `حقق 80%+ في المرحلة ${st.dayNumber}`
                          : `Score 80%+ in Stage ${st.dayNumber}`}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* FAVORITES */}
      {activeTab === 'favorites' && (
        <section className="space-y-3">
          {user.favorites.length === 0 ? (
            <div className="skeuo-parchment rounded-3xl p-8 text-center text-sm font-bold text-[#7C6055]">
              {t.noFavorites}
            </div>
          ) : (
            user.favorites.map((fav) => (
              <div
                key={fav.id}
                className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between text-xs font-extrabold text-[#5C162E] dark:text-[#FAE084]">
                  <span className="flex items-center gap-1.5">
                    <Bookmark className="w-4 h-4 fill-current" />
                    {lang === 'ar' ? fav.referenceAr : fav.referenceEn} ({fav.verseNumber})
                  </span>
                  <span>
                    {t.stage} {fav.stageId}
                  </span>
                </div>
                <p className="font-scripture text-lg text-[#2D1B15] dark:text-[#F5EBD9]">
                  «{lang === 'ar' ? fav.textAr : fav.textEn}»
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(lang === 'ar' ? fav.textAr : fav.textEn);
                      setCopiedId(fav.id);
                      setTimeout(() => setCopiedId(null), 1800);
                    }}
                    className="skeuo-btn skeuo-btn-parchment px-3 py-1.5 text-xs"
                  >
                    {copiedId === fav.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === fav.id ? t.copied : t.copyVerse}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShareFav(fav)}
                    className="skeuo-btn skeuo-btn-maroon px-3 py-1.5 text-xs"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#FAE084]" />
                    <span>{t.createShareCard}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {shareFav && (
        <ShareCardModal
          isOpen={true}
          onClose={() => setShareFav(null)}
          verseText={lang === 'ar' ? shareFav.textAr : shareFav.textEn}
          reference={`${lang === 'ar' ? shareFav.referenceAr : shareFav.referenceEn} : ${shareFav.verseNumber}`}
          stageNumber={shareFav.stageId}
        />
      )}
    </main>
  );
};
