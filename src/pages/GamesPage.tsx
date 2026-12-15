import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Gamepad2, Heart, Play, Sparkles, Trophy } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { GameItem, gamesService, PositiveCard } from '../services/gamesService';
import { pointsService, PointWallet, WeeklyLeaderEntry } from '../services/pointsService';

export const GamesPage: React.FC = () => {
  const { lang, authProfile } = useApp();
  const [tab, setTab] = useState<'games' | 'cards' | 'leaderboard'>('games');
  const [mode, setMode] = useState<'daily' | 'free'>('daily');

  const [games, setGames] = useState<GameItem[]>([]);
  const [cards, setCards] = useState<PositiveCard[]>([]);
  const [leaders, setLeaders] = useState<WeeklyLeaderEntry[]>([]);
  const [wallet, setWallet] = useState<PointWallet>({
    userId: '',
    gamePoints: 0,
    spiritualPoints: 0,
  });

  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [quickAnswer, setQuickAnswer] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAll = async () => {
    const [gList, cList, lList] = await Promise.all([
      gamesService.getGames(),
      gamesService.getPositiveCards(),
      pointsService.getLeaderboard(),
    ]);
    setGames(gList);
    setCards(cList);
    setLeaders(lList);
    if (authProfile?.id) {
      setWallet(await pointsService.getMyWallet(authProfile.id));
    }
  };

  useEffect(() => {
    void loadAll();
  }, [authProfile?.id]);

  const handleCompleteMiniGame = async (game: GameItem) => {
    if (!authProfile?.id) {
      setFeedback(lang === 'ar' ? 'سجّل الدخول أولاً لحفظ نقاطك!' : 'Sign in first to save points!');
      return;
    }
    await gamesService.recordAttempt(authProfile.id, game.id, mode, 100, game.rewardPoints);
    await pointsService.awardPoints(
      authProfile.id,
      'game',
      game.rewardPoints,
      `${game.titleEn} (${mode})`
    );
    setFeedback(
      lang === 'ar'
        ? `أحسنت! تم إضافة +${game.rewardPoints} نقطة ألعاب لرصيدك.`
        : `Well done! +${game.rewardPoints} game points added.`
    );
    setActiveGameId(null);
    setQuickAnswer('');
    await loadAll();
  };

  return (
    <main className="mx-auto max-w-5xl px-3 sm:px-4 pt-5 pb-28 space-y-6">
      {/* Dual Wallet Banner */}
      <section className="skeuo-maroon-panel skeuo-stitched rounded-[2rem] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl skeuo-brass flex items-center justify-center">
            <Gamepad2 className="w-6 h-6 text-[#2C1A0E]" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#FAE084]">
              {lang === 'ar' ? 'الألعاب والبطاقات الإيجابية' : 'Games & Positive Cards'}
            </h1>
            <p className="text-xs text-[#E8DCC8]">
              {lang === 'ar'
                ? 'تحديات كتابية يومية، فوازير، ولوحة المتصدرين الأسبوعية'
                : 'Daily Bible challenges, riddles, and weekly leaderboard'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-black">
          <div className="skeuo-brass px-3.5 py-2 rounded-xl text-[#2C1A0E]">
            🎮 {wallet.gamePoints} {lang === 'ar' ? 'نقطة ألعاب' : 'Game Pts'}
          </div>
          <div className="skeuo-parchment px-3.5 py-2 rounded-xl text-[#5C162E] dark:text-[#FAE084]">
            🕊️ {wallet.spiritualPoints} {lang === 'ar' ? 'نقطة روحية' : 'Spiritual Pts'}
          </div>
        </div>
      </section>

      {feedback && (
        <div className="skeuo-brass rounded-2xl px-4 py-3 text-xs font-black flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="skeuo-inset rounded-2xl p-1.5 grid grid-cols-3 gap-1.5 text-xs font-black">
        <button
          type="button"
          onClick={() => setTab('games')}
          className={`py-2.5 rounded-xl cursor-pointer ${
            tab === 'games' ? 'skeuo-btn-maroon text-white' : ''
          }`}
        >
          {lang === 'ar' ? 'الألعاب الستة' : '6 Bible Games'}
        </button>
        <button
          type="button"
          onClick={() => setTab('cards')}
          className={`py-2.5 rounded-xl cursor-pointer ${
            tab === 'cards' ? 'skeuo-btn-maroon text-white' : ''
          }`}
        >
          {lang === 'ar' ? 'البطاقات الإيجابية' : 'Positive Cards'}
        </button>
        <button
          type="button"
          onClick={() => setTab('leaderboard')}
          className={`py-2.5 rounded-xl cursor-pointer ${
            tab === 'leaderboard' ? 'skeuo-btn-maroon text-white' : ''
          }`}
        >
          {lang === 'ar' ? 'المتصدرون' : 'Leaderboard'}
        </button>
      </div>

      {tab === 'games' && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-black">
            <button
              type="button"
              onClick={() => setMode('daily')}
              className={`skeuo-btn px-4 py-2 ${
                mode === 'daily' ? 'skeuo-btn-gold' : 'skeuo-btn-parchment'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'التحدي اليومي' : 'Daily Challenge'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('free')}
              className={`skeuo-btn px-4 py-2 ${
                mode === 'free' ? 'skeuo-btn-gold' : 'skeuo-btn-parchment'
              }`}
            >
              <span>{lang === 'ar' ? 'اللعب الحر' : 'Free Play'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {games.map((g) => (
              <div
                key={g.id}
                className="skeuo-parchment skeuo-stitched rounded-3xl p-5 flex flex-col justify-between gap-4 text-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="skeuo-brass px-2.5 py-0.5 rounded-full text-[10px] font-black">
                      +{g.rewardPoints} {lang === 'ar' ? 'نقطة' : 'Pts'}
                    </span>
                  </div>
                  <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                    {lang === 'ar' ? g.titleAr : g.titleEn}
                  </h2>
                  <p className="opacity-85 leading-relaxed">
                    {lang === 'ar' ? g.descriptionAr : g.descriptionEn}
                  </p>
                </div>

                {activeGameId === g.id ? (
                  <div className="skeuo-inset rounded-2xl p-3 space-y-2">
                    <input
                      type="text"
                      value={quickAnswer}
                      onChange={(e) => setQuickAnswer(e.target.value)}
                      placeholder={lang === 'ar' ? 'اكتب إجابتك / أتمم التحدي...' : 'Enter answer...'}
                      className="w-full rounded-lg bg-white/70 dark:bg-black/30 px-2.5 py-1.5 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleCompleteMiniGame(g)}
                      className="skeuo-btn skeuo-btn-gold w-full py-2 text-xs"
                    >
                      {lang === 'ar' ? 'إتمام واستلام النقاط' : 'Complete & Claim'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveGameId(g.id)}
                    className="skeuo-btn skeuo-btn-maroon w-full py-2.5 text-xs"
                  >
                    <Play className="w-3.5 h-3.5 text-[#FAE084]" />
                    <span>{lang === 'ar' ? 'ابدأ اللعب' : 'Play Now'}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'cards' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cards.map((c) => (
            <div key={c.id} className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="skeuo-brass px-2.5 py-0.5 rounded-full text-[10px] font-black">
                  {c.cardType}
                </span>
                <span className="font-black text-[#5C162E] dark:text-[#FAE084]">
                  +{c.rewardPoints} {lang === 'ar' ? 'نقطة' : 'Pts'}
                </span>
              </div>
              <h3 className="text-base font-black text-[#5C162E] dark:text-[#FAE084]">
                {lang === 'ar' ? c.titleAr : c.titleEn}
              </h3>
              <p className="leading-relaxed">{lang === 'ar' ? c.contentAr : c.contentEn}</p>
              {c.answerHint && (
                <div className="skeuo-inset rounded-xl p-2 text-[11px] font-bold">
                  💡 {c.answerHint}
                </div>
              )}
              {authProfile && (
                <button
                  type="button"
                  onClick={async () => {
                    await pointsService.awardPoints(
                      authProfile.id,
                      'spiritual',
                      c.rewardPoints,
                      c.titleEn
                    );
                    setFeedback(
                      lang === 'ar'
                        ? `تمت إضافة +${c.rewardPoints} نقطة روحية!`
                        : `+${c.rewardPoints} spiritual points added!`
                    );
                    await loadAll();
                  }}
                  className="skeuo-btn skeuo-btn-gold px-4 py-2 text-xs"
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'أتممتها / استلم النقاط' : 'Complete & Claim'}</span>
                </button>
              )}
            </div>
          ))}
        </section>
      )}

      {tab === 'leaderboard' && (
        <section className="skeuo-parchment skeuo-stitched rounded-3xl p-5 space-y-2.5 text-xs">
          <h2 className="text-base font-black text-[#5C162E] dark:text-[#FAE084] flex items-center gap-2 mb-3">
            <Trophy className="w-5 h-5 text-[#D4AF37]" />
            <span>{lang === 'ar' ? 'لوحة المتصدرين الأسبوعية' : 'Weekly Leaderboard'}</span>
          </h2>
          {leaders.length === 0 ? (
            <p className="text-center opacity-75 py-4">
              {lang === 'ar' ? 'لا توجد نقاط مسجلة بعد.' : 'No points recorded yet.'}
            </p>
          ) : (
            leaders.map((l, idx) => (
              <div
                key={l.userId}
                className="skeuo-inset rounded-2xl p-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 font-black">
                  <span className="w-7 h-7 rounded-full skeuo-brass flex items-center justify-center text-[#2C1A0E]">
                    #{idx + 1}
                  </span>
                  <span>{l.fullName}</span>
                </div>
                <div className="flex items-center gap-2 font-black">
                  <span className="skeuo-brass px-2.5 py-1 rounded-xl text-[#2C1A0E]">
                    🎮 {l.gamePoints}
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-black/10 dark:bg-black/30">
                    <Award className="w-3 h-3 inline me-1" />
                    {l.spiritualPoints}
                  </span>
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </main>
  );
};
