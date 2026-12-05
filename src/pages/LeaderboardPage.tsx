import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Crown, Flame, Medal, MessageCircle, Trophy, Users } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { getRankForStages } from '../data/mockData';
import { dataService } from '../services/dataService';

export const LeaderboardPage: React.FC = () => {
  const { user, config, lang, t, setTeamChatModalOpen } = useApp();
  const [tab, setTab] = useState<'players' | 'teams'>('players');

  if (!user) return <Navigate to="/auth?mode=login" replace />;

  const leaderboard = dataService.getLeaderboard();
  const teamLeaderboard = dataService.getTeamLeaderboard();
  const teams = dataService.getTeams();
  const top3 = leaderboard.slice(0, 3);

  const getTeamName = (teamId: string) => {
    const tm = teams.find((x) => x.id === teamId);
    return tm ? (lang === 'ar' ? tm.nameAr : tm.nameEn) : '';
  };

  const podiumSlots = [
    { entry: top3[1], place: 2, height: 'h-24', medalClass: 'from-slate-100 to-slate-400 text-slate-900' },
    { entry: top3[0], place: 1, height: 'h-32', medalClass: 'skeuo-coin text-[#2C1A0E]' },
    { entry: top3[2], place: 3, height: 'h-20', medalClass: 'from-amber-600 to-amber-900 text-white' },
  ];

  return (
    <main className="mx-auto max-w-5xl px-2.5 sm:px-4 pt-4 sm:pt-5 pb-28 space-y-5 sm:space-y-6">
      {/* Top 3 Podium Showcase */}
      <section className="skeuo-leather skeuo-stitched rounded-[2rem] p-4 sm:p-8 text-center space-y-5 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Crown className="w-6 h-6 text-[#FAE084]" />
            <h1 className="text-xl sm:text-2xl font-black text-[#FAE084]">
              {t.leaderboardTitle}
            </h1>
          </div>

          <div className="skeuo-inset rounded-full p-1 inline-flex">
            <button
              type="button"
              onClick={() => setTab('players')}
              className={`px-4 py-1.5 rounded-full text-xs font-extrabold cursor-pointer flex items-center gap-1.5 ${
                tab === 'players' ? 'skeuo-btn-maroon text-white' : 'text-[#D7C3AE]'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>{t.leaderboardTabPlayers}</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('teams')}
              className={`px-4 py-1.5 rounded-full text-xs font-extrabold cursor-pointer flex items-center gap-1.5 ${
                tab === 'teams' ? 'skeuo-btn-maroon text-white' : 'text-[#D7C3AE]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t.leaderboardTabTeams}</span>
            </button>
          </div>
        </div>

        {/* Top 3 Podium */}
        <div className="grid grid-cols-3 gap-2 sm:gap-6 items-end max-w-xl mx-auto pt-2 sm:pt-3">
          {podiumSlots.map(({ entry, place, height, medalClass }) => (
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
                className={`w-full ${height} rounded-t-2xl flex flex-col items-center justify-center ${
                  place === 1 ? 'skeuo-brass text-[#2C1A0E]' : 'skeuo-maroon-panel'
                }`}
              >
                <span className="text-xl font-black">#{place}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Full Ranked List or Teams */}
      {tab === 'players' ? (
        <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-5 space-y-2.5">
          {leaderboard.map((entry, idx) => {
            const rank = getRankForStages(entry.completedCount, config.ranks, lang);
            const isMe = entry.id === user.id;
            return (
              <div
                key={entry.id}
                className={`rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                  isMe ? 'skeuo-maroon-panel ring-2 ring-[#D4AF37]' : 'skeuo-inset'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-full skeuo-brass flex items-center justify-center font-black text-xs text-[#2C1A0E] shrink-0">
                    #{idx + 1}
                  </span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`font-extrabold text-sm ${
                          isMe ? 'text-[#FFF7E6]' : 'text-[#3E2723] dark:text-[#F5EBD9]'
                        }`}
                      >
                        {entry.name}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-black/20 text-[10px] font-bold text-[#FAE084]">
                        {entry.playerCode}
                      </span>
                    </div>
                    <div
                      className={`text-[11px] ${
                        isMe ? 'text-[#E8DCC8]' : 'text-[#7C6055] dark:text-[#A68C7D]'
                      }`}
                    >
                      {lang === 'ar' ? rank.nameAr : rank.nameEn} • {getTeamName(entry.teamId)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-xs font-extrabold flex items-center gap-1 text-amber-500">
                    <Flame className="w-3.5 h-3.5 fill-current" />
                    {entry.dailyStreak}
                  </span>
                  <div className="skeuo-brass px-3 py-1 rounded-xl text-xs font-black text-[#2C1A0E]">
                    {entry.points.toLocaleString()} {t.points}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTeamChatModalOpen(true)}
              className="skeuo-btn skeuo-btn-gold px-5 py-2.5 text-xs sm:text-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.teamChatBtn}</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teamLeaderboard.map((row, idx) => (
              <div
                key={row.team.id}
                className="skeuo-parchment skeuo-stitched rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full skeuo-brass p-0.5 overflow-hidden shrink-0">
                    <img
                      src={row.team.logoUrl || '/logo.png'}
                      alt={row.team.nameEn}
                      className="w-full h-full rounded-full object-cover bg-[#F5EFE6]"
                    />
                  </div>
                  <div>
                    <h3 className="font-black text-sm text-[#5C162E] dark:text-[#FAE084]">
                      #{idx + 1} {lang === 'ar' ? row.team.nameAr : row.team.nameEn}
                    </h3>
                    <p className="text-xs text-[#7C6055] dark:text-[#D7C3AE]">
                      {row.memberCount} {lang === 'ar' ? 'متسابق' : 'runners'} • {t.completedStages}:{' '}
                      {row.avgCompleted}/43
                    </p>
                  </div>
                </div>
                <div className="skeuo-brass px-3 py-1.5 rounded-xl text-xs font-black text-[#2C1A0E]">
                  {row.totalPoints.toLocaleString()} {t.points}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
