import React, { useMemo, useState } from 'react';
import { Box, Crown, Moon, Shield, Sparkles, Sun, Swords } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { dataService } from '../services/dataService';
import { ChestOutcomeType, ChestResult } from '../types/models';

interface TreasureChestGameProps {
  onFinish: () => void;
}

export const TreasureChestGame: React.FC<TreasureChestGameProps> = ({ onFinish }) => {
  const { user, setUser, lang, t } = useApp();

  const maxWager = Math.max(20, Math.min(500, user?.points || 50));
  const [wager, setWager] = useState<number>(Math.min(100, maxWager));
  const [stealArena, setStealArena] = useState<boolean>(false);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [result, setResult] = useState<ChestResult | null>(null);

  const shuffledChests = useMemo<ChestOutcomeType[]>(() => {
    const arr: ChestOutcomeType[] = ['light', 'empty', 'darkness'];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, []);

  if (!user) return null;

  const canWager = user.points >= 20;

  const handlePick = (idx: number) => {
    if (pickedIndex !== null || !canWager) return;
    setPickedIndex(idx);
    const outcome = shuffledChests[idx];
    const { updatedUser, result: res } = dataService.playTreasureChest(
      user,
      wager,
      outcome,
      stealArena
    );
    setUser(updatedUser);
    setResult(res);
  };

  return (
    <div className="skeuo-leather skeuo-stitched rounded-[2rem] p-4 sm:p-8 space-y-5 sm:space-y-6 text-center">
      <div className="space-y-2">
        <div className="w-16 h-16 rounded-full skeuo-brass flex items-center justify-center mx-auto">
          <Sparkles className="w-8 h-8 text-[#2C1A0E]" />
        </div>
        <h2 className="text-2xl font-black text-[#FAE084]">{t.chestTitle}</h2>
        <p className="text-xs sm:text-sm text-[#E8DCC8] max-w-lg mx-auto">{t.chestSubtitle}</p>
      </div>

      {/* Rules */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 px-3 py-2 text-[#FAE084] font-bold flex items-center justify-center gap-1.5">
          <Sun className="w-4 h-4 shrink-0" />
          <span>{t.chestRulesLight}</span>
        </div>
        <div className="rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-[#E8DCC8] font-bold flex items-center justify-center gap-1.5">
          <Box className="w-4 h-4 shrink-0" />
          <span>{t.chestRulesEmpty}</span>
        </div>
        <div className="rounded-xl bg-rose-950/50 border border-rose-500/30 px-3 py-2 text-rose-200 font-bold flex items-center justify-center gap-1.5">
          <Moon className="w-4 h-4 shrink-0" />
          <span>{t.chestRulesDark}</span>
        </div>
      </div>

      {/* Equipped Store Protection Badges */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
        <span className="px-3 py-1 rounded-full bg-black/30 border border-[#D4AF37]/40 text-[#FAE084] font-bold flex items-center gap-1.5">
          <Crown className="w-3.5 h-3.5" />
          {lang === 'ar' ? 'خوذة الخلاص' : 'Helmet of Salvation'}:{' '}
          {user.inventory.helmetOfSalvationItem || 0}
        </span>
        <span className="px-3 py-1 rounded-full bg-black/30 border border-[#D4AF37]/40 text-[#FAE084] font-bold flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5" />
          {lang === 'ar' ? 'ترس الإيمان' : 'Shield of Faith'}:{' '}
          {user.inventory.shieldOfFaithItem || 0}
        </span>
      </div>

      {!result && (
        <div className="skeuo-parchment rounded-2xl p-4 max-w-md mx-auto space-y-4 text-[#2D1B15] dark:text-[#F5EBD9]">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span>{t.chestWagerLabel}:</span>
            <span className="skeuo-brass px-3 py-1 rounded-full text-sm font-black text-[#2C1A0E]">
              {wager} {t.points}
            </span>
          </div>

          {canWager && (
            <>
              <input
                type="range"
                min={20}
                max={maxWager}
                step={10}
                value={wager}
                onChange={(e) => setWager(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer"
              />
              <div className="flex justify-center gap-2">
                {[40, 100, 200].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={user.points < preset}
                    onClick={() => setWager(preset)}
                    className="skeuo-btn skeuo-btn-parchment px-3 py-1 text-xs"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Steal Arena Toggle */}
          <label className="skeuo-inset rounded-xl p-3 flex items-center justify-between gap-2 cursor-pointer text-xs font-extrabold">
            <span className="flex items-center gap-1.5">
              <Swords className="w-4 h-4 text-[#5C162E] dark:text-[#FAE084]" />
              <span>{t.stealArenaLabel}</span>
            </span>
            <input
              type="checkbox"
              checked={stealArena}
              onChange={(e) => setStealArena(e.target.checked)}
              className="w-4 h-4 accent-[#5C162E]"
            />
          </label>
        </div>
      )}

      {/* 3 Physical Treasure Chests */}
      <div>
        <p className="text-xs font-extrabold text-[#FAE084] mb-4">{t.chestPickPrompt}</p>
        <div className="grid grid-cols-3 gap-2 sm:gap-5 max-w-xl mx-auto">
          {shuffledChests.map((outcome, idx) => {
            const isPicked = pickedIndex === idx;
            const isRevealed = pickedIndex !== null;
            const displayOutcome = isPicked && result ? result.outcome : outcome;

            return (
              <button
                key={idx}
                type="button"
                disabled={isRevealed || !canWager}
                onClick={() => handlePick(idx)}
                className={`rounded-2xl sm:rounded-3xl p-2.5 sm:p-6 flex flex-col items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                  !isRevealed
                    ? 'skeuo-brass hover:scale-105 active:translate-y-1'
                    : isPicked
                      ? 'skeuo-maroon-panel ring-4 ring-[#FAE084] animate-chest-shake'
                      : 'bg-black/35 border border-white/10 opacity-60'
                }`}
              >
                <div
                  className={`w-11 h-11 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl flex items-center justify-center ${
                    isRevealed
                      ? displayOutcome === 'light'
                        ? 'bg-amber-400 text-[#2C1A0E]'
                        : displayOutcome === 'empty'
                          ? 'bg-stone-600 text-stone-200'
                          : 'bg-rose-950 text-rose-200'
                      : 'skeuo-leather border border-[#FAE084]/40'
                  }`}
                >
                  {!isRevealed ? (
                    <Box className="w-6 h-6 sm:w-8 sm:h-8 text-[#FAE084]" />
                  ) : displayOutcome === 'light' ? (
                    <Sun className="w-6 h-6 sm:w-8 sm:h-8" />
                  ) : displayOutcome === 'empty' ? (
                    <Box className="w-6 h-6 sm:w-8 sm:h-8" />
                  ) : (
                    <Moon className="w-6 h-6 sm:w-8 sm:h-8" />
                  )}
                </div>

                <span className="text-[10px] sm:text-xs font-black leading-tight">
                  {!isRevealed
                    ? `${lang === 'ar' ? 'صندوق' : 'Chest'} #${idx + 1}`
                    : displayOutcome === 'light'
                      ? lang === 'ar'
                        ? 'نور مضاعف'
                        : 'Double Light'
                      : displayOutcome === 'empty'
                        ? lang === 'ar'
                          ? 'صندوق فاضي'
                          : 'Empty Chest'
                        : lang === 'ar'
                          ? 'ظلام'
                          : 'Darkness'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {result && (
        <div className="skeuo-parchment rounded-2xl p-5 max-w-md mx-auto space-y-3 text-[#2D1B15] dark:text-[#F5EBD9]">
          <div className="text-base sm:text-lg font-black text-[#5C162E] dark:text-[#FAE084]">
            {result.shieldUsed
              ? t.chestResultHelmet
              : result.outcome === 'light'
                ? t.chestResultLight
                : result.outcome === 'empty'
                  ? t.chestResultEmpty
                  : t.chestResultDark}
          </div>

          {result.stealBlocked && (
            <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              🛡️ {t.stealBlockedMsg}
            </div>
          )}

          {Boolean(result.stolenAmount) && (
            <div className="text-xs font-extrabold text-rose-700 dark:text-rose-400">
              ⚔️{' '}
              {lang === 'ar'
                ? `تمت سرقة ${result.stolenAmount} نقطة في ساحة السرقة!`
                : `Lost ${result.stolenAmount} pts in the Steal Arena!`}
            </div>
          )}

          <div className="text-sm font-extrabold">
            {result.netPointsChange >= 0 ? `+${result.netPointsChange}` : result.netPointsChange}{' '}
            {t.points}
            {result.netTalentsChange > 0
              ? ` • +${result.netTalentsChange} ${t.talentsPlural}`
              : ''}
          </div>

          <button
            type="button"
            onClick={onFinish}
            className="skeuo-btn skeuo-btn-gold w-full py-3 text-sm"
          >
            {t.backToMap}
          </button>
        </div>
      )}
    </div>
  );
};
