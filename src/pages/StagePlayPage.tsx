import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Coins,
  Flag,
  Flame,
  Play,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { DailyReadingModal } from '../components/DailyReadingModal';
import { TreasureChestGame } from '../components/TreasureChestGame';
import { useApp } from '../contexts/AppContext';
import { dataService } from '../services/dataService';
import { isStageUnlockedBySchedule } from '../utils/dateEngine';

type Phase = 'story' | 'rules' | 'quiz' | 'results' | 'chest';

export const StagePlayPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, setUser, config, stages, lang, t, previewUnlockAll, setFinaleModalOpen } =
    useApp();

  const stageId = Number(id);
  const stage = useMemo(() => stages.find((s) => s.id === stageId), [stages, stageId]);

  const baseSeconds = 20;

  const [phase, setPhase] = useState<Phase>('story');
  const [readingOpen, setReadingOpen] = useState(false);
  const [useBooster, setUseBooster] = useState(false);

  const [qIndex, setQIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(baseSeconds);
  const [timerFrozen, setTimerFrozen] = useState(false);
  const [hiddenChoiceIdx, setHiddenChoiceIdx] = useState<number | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [essayAnswer, setEssayAnswer] = useState('');
  const [essaySubmitted, setEssaySubmitted] = useState(false);
  const [essayIsCorrect, setEssayIsCorrect] = useState(false);
  const [isTimedOut, setIsTimedOut] = useState(false);

  const [correctCount, setCorrectCount] = useState(0);
  const [rawPoints, setRawPoints] = useState(0);
  const [speedSum, setSpeedSum] = useState(0);
  const [answerStreak, setAnswerStreak] = useState(user?.answerStreak || 0);

  // Report Question modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportToast, setReportToast] = useState(false);

  const [summary, setSummary] = useState<{
    pointsAwarded: number;
    talentsAwarded: number;
    witnessJustUnlocked: boolean;
    percentage: number;
  } | null>(null);

  useEffect(() => {
    setPhase('story');
    setQIndex(0);
    setTimeLeft(baseSeconds);
    setTimerFrozen(false);
    setHiddenChoiceIdx(null);
    setSelectedChoice(null);
    setEssayAnswer('');
    setEssaySubmitted(false);
    setEssayIsCorrect(false);
    setIsTimedOut(false);
    setCorrectCount(0);
    setRawPoints(0);
    setSpeedSum(0);
    setAnswerStreak(user?.answerStreak || 0);
    setSummary(null);
  }, [stageId]);

  useEffect(() => {
    if (phase !== 'quiz' || selectedChoice !== null || essaySubmitted || isTimedOut || timerFrozen) return;
    if (timeLeft <= 0) {
      setIsTimedOut(true);
      setAnswerStreak(0);
      return;
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, selectedChoice, essaySubmitted, isTimedOut, timerFrozen, timeLeft]);

  if (!user) return <Navigate to="/auth?mode=login" replace />;
  if (!stage) return <Navigate to="/map" replace />;

  const isUnlocked = isStageUnlockedBySchedule({
    startDateStr: config.marathonStartDate,
    stageNumber: stage.id,
    visibilityMode: stage.visibilityMode,
    unlockAllOverride: config.unlockAllOverride,
    previewUnlockAll,
  });

  if (!isUnlocked) return <Navigate to="/map" replace />;

  const currentQuestion = stage.questions[qIndex];
  const currentQType = currentQuestion?.questionType || 'mcq';
  const isQuestionAnswered = selectedChoice !== null || essaySubmitted || isTimedOut;
  const dailyBonusPct = Math.min(user.dailyStreak * 5, 40);
  const answerStreakPct = Math.min(answerStreak * 2, 15);
  const choiceLetters = lang === 'ar' ? ['أ', 'ب', 'ج'] : ['A', 'B', 'C'];

  const normalizeText = (txt: string) =>
    txt
      .trim()
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const awardQuestionCorrect = () => {
    const nextStreak = answerStreak + 1;
    const streakMult = 1 + Math.min(nextStreak * 2, 15) / 100;
    const baseQ = 25 + timeLeft * 2;
    const weaknessMult = currentQuestion.isWeaknessPoint ? 2 : 1;
    const earned = Math.round(baseQ * weaknessMult * streakMult);

    setAnswerStreak(nextStreak);
    setCorrectCount((c) => c + 1);
    setRawPoints((p) => p + earned);
  };

  const handleSelectChoice = (idx: number) => {
    if (isQuestionAnswered) return;
    setSelectedChoice(idx);
    setSpeedSum((s) => s + timeLeft / baseSeconds);

    if (idx === currentQuestion.correctIndex) {
      awardQuestionCorrect();
    } else {
      setAnswerStreak(0);
    }
  };

  const handleSubmitEssay = (e: React.FormEvent) => {
    e.preventDefault();
    if (isQuestionAnswered || !essayAnswer.trim()) return;
    setSpeedSum((s) => s + timeLeft / baseSeconds);

    const expectedRaw =
      (lang === 'ar' ? currentQuestion.correctAnswerAr : currentQuestion.correctAnswerEn) ||
      currentQuestion.correctAnswerAr ||
      '';
    const normUser = normalizeText(essayAnswer);

    let isCorrect = false;
    if (!expectedRaw.trim()) {
      isCorrect = normUser.length >= 2;
    } else {
      const acceptedList = expectedRaw
        .split(/[,،\n]+/)
        .map(normalizeText)
        .filter(Boolean);
      isCorrect = acceptedList.some(
        (kw) => normUser === kw || normUser.includes(kw) || kw.includes(normUser)
      );
    }

    setEssayIsCorrect(isCorrect);
    setEssaySubmitted(true);
    if (isCorrect) {
      awardQuestionCorrect();
    } else {
      setAnswerStreak(0);
    }
  };

  const handleNextQuestion = () => {
    if (qIndex < stage.questions.length - 1) {
      setQIndex((i) => i + 1);
      setTimeLeft(baseSeconds);
      setTimerFrozen(false);
      setHiddenChoiceIdx(null);
      setSelectedChoice(null);
      setEssayAnswer('');
      setEssaySubmitted(false);
      setEssayIsCorrect(false);
      setIsTimedOut(false);
    } else {
      const res = dataService.completeStage(user, {
        stageId: stage.id,
        correctCount,
        totalQuestions: stage.questions.length,
        rawPoints: Math.max(rawPoints, 20),
        avgSpeedRatio: speedSum / stage.questions.length,
        newAnswerStreak: answerStreak,
        usedTalentBooster: useBooster,
      });
      setUser(res.updatedUser);
      setSummary({
        pointsAwarded: res.pointsAwarded,
        talentsAwarded: res.talentsAwarded,
        witnessJustUnlocked: res.witnessJustUnlocked,
        percentage: res.percentage,
      });
      setPhase('results');
    }
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || !reportReason.trim()) return;
    dataService.submitQuestionReport({
      stageId: stage.id,
      questionId: currentQuestion.id,
      questionText: lang === 'ar' ? currentQuestion.questionAr : currentQuestion.questionEn,
      userId: user.id,
      userName: user.name,
      playerCode: user.playerCode,
      reason: reportReason.trim(),
    });
    setReportReason('');
    setReportOpen(false);
    setReportToast(true);
    setTimeout(() => setReportToast(false), 2600);
  };

  return (
    <main className="mx-auto max-w-3xl px-2.5 sm:px-4 pt-4 sm:pt-5 pb-28 space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/map')}
          className="skeuo-btn skeuo-btn-parchment px-4 py-2 text-xs"
        >
          {lang === 'ar' ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{t.backToMap}</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="skeuo-inset rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-xs font-extrabold">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>+{dailyBonusPct}%</span>
          </div>
          <div className="skeuo-inset rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-xs font-extrabold">
            <Zap className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>+{answerStreakPct}%</span>
          </div>
        </div>
      </div>

      {/* 1. INTRO STORY CARD */}
      {phase === 'story' && (
        <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="skeuo-wax-seal px-4 py-1.5 rounded-full text-xs font-black text-[#FAE084]">
              {t.stage} {stage.dayNumber} / 43
            </span>
            {stage.isBoss && (
              <span className="skeuo-brass px-3.5 py-1 rounded-full text-xs font-black flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                <span>{lang === 'ar' ? stage.bossTitleAr : stage.bossTitleEn}</span>
              </span>
            )}
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#5C162E] dark:text-[#FAE084]">
              {lang === 'ar' ? stage.titleAr : stage.titleEn}
            </h1>
            <p className="text-xs font-bold text-[#7C6055] dark:text-[#D7C3AE] mt-1">
              {lang === 'ar' ? stage.themeAr : stage.themeEn} •{' '}
              {lang === 'ar' ? stage.reading.referenceAr : stage.reading.referenceEn}
            </p>
          </div>

          <div className="skeuo-inset rounded-2xl p-5">
            <h2 className="text-xs font-black uppercase text-[#5C162E] dark:text-[#FAE084] mb-2">
              {t.stepATitle}
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#2D1B15] dark:text-[#F5EBD9]">
              {lang === 'ar' ? stage.storyAr : stage.storyEn}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setReadingOpen(true)}
              className="skeuo-btn skeuo-btn-gold px-5 py-3 text-sm"
            >
              <BookOpen className="w-4 h-4" />
              <span>{t.readChapterBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => setPhase('rules')}
              className="skeuo-btn skeuo-btn-maroon px-7 py-3.5 text-sm sm:text-base"
            >
              <Play className="w-4 h-4 fill-current text-[#FAE084]" />
              <span>{t.onboardingNext}</span>
            </button>
          </div>
        </section>
      )}

      {/* 2. SPEED RULES CARD */}
      {phase === 'rules' && (
        <section className="skeuo-leather skeuo-stitched rounded-[2rem] p-6 sm:p-8 space-y-6 text-center">
          <div className="w-16 h-16 rounded-full skeuo-brass flex items-center justify-center mx-auto">
            <Timer className="w-8 h-8 text-[#2C1A0E]" />
          </div>

          <h2 className="text-2xl font-black text-[#FAE084]">{t.speedRulesTitle}</h2>
          <p className="text-sm text-[#E8DCC8] max-w-lg mx-auto leading-relaxed">
            {t.speedRulesDesc}
          </p>

          {user.inventory.talentBooster > 0 && (
            <label className="skeuo-parchment rounded-2xl p-3.5 max-w-md mx-auto flex items-center justify-between cursor-pointer text-xs font-extrabold text-[#2D1B15] dark:text-[#F5EBD9]">
              <span className="flex items-center gap-2">
                <Coins className="w-4 h-4 text-[#D4AF37]" />
                {lang === 'ar'
                  ? `تفعيل بركة مضاعفة الوزنات (+50%)`
                  : `Activate Talent Multiplier (+50%)`}
              </span>
              <input
                type="checkbox"
                checked={useBooster}
                onChange={(e) => setUseBooster(e.target.checked)}
                className="w-4 h-4 accent-[#5C162E]"
              />
            </label>
          )}

          <button
            type="button"
            onClick={() => {
              setPhase('quiz');
              setTimeLeft(baseSeconds);
            }}
            className="skeuo-btn skeuo-btn-gold px-8 py-3.5 text-base"
          >
            <Zap className="w-5 h-5" />
            <span>{t.startQuizBtn}</span>
          </button>
        </section>
      )}

      {/* 3. TIMED MCQ FLOORS ("الطوابق") */}
      {phase === 'quiz' && currentQuestion && (
        <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-5 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#C9B596]/70 dark:border-[#4C332D]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="skeuo-maroon-panel px-3.5 py-1.5 rounded-xl text-xs font-black text-[#FAE084]">
                {t.questionOf} {qIndex + 1} / {stage.questions.length}
              </span>
              {currentQuestion.isWeaknessPoint && (
                <span className="skeuo-brass px-3 py-1.5 rounded-xl text-xs font-black animate-pulse">
                  ⚡ {t.weaknessBadge}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="skeuo-btn skeuo-btn-parchment px-3 py-1.5 text-[11px]"
              >
                <Flag className="w-3.5 h-3.5 text-rose-700" />
                <span>{t.reportQuestionBtn}</span>
              </button>

              <div
                className={`skeuo-inset rounded-xl px-3.5 py-1.5 flex items-center gap-2 ${
                  timeLeft <= 6 && !timerFrozen ? 'ring-2 ring-rose-500 text-rose-600' : ''
                }`}
              >
                <Timer className="w-4 h-4 text-[#D4AF37]" />
                <span className="text-base font-black tabular-nums">{timeLeft}s</span>
              </div>
            </div>
          </div>

          <div className="skeuo-inset h-3 rounded-full p-0.5 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                timerFrozen ? 'bg-sky-500' : timeLeft <= 6 ? 'bg-rose-600' : 'skeuo-brass'
              }`}
              style={{ width: `${Math.min(100, Math.round((timeLeft / baseSeconds) * 100))}%` }}
            />
          </div>

          <div className="skeuo-inset rounded-2xl p-5">
            <h2 className="text-lg sm:text-xl font-black text-[#2D1B15] dark:text-[#F5EBD9]">
              {lang === 'ar' ? currentQuestion.questionAr : currentQuestion.questionEn}
            </h2>
          </div>

          {!isQuestionAnswered && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={user.inventory.timeFreeze <= 0 || timerFrozen}
                onClick={() => {
                  setUser(dataService.consumeInventoryItem(user, 'timeFreeze'));
                  setTimerFrozen(true);
                  setTimeLeft((s) => s + 10);
                  setTimeout(() => setTimerFrozen(false), 10000);
                }}
                className="skeuo-btn skeuo-btn-parchment px-3.5 py-2 text-xs"
              >
                <Clock className="w-3.5 h-3.5 text-sky-600" />
                <span>
                  {t.useTimeFreeze} ({user.inventory.timeFreeze})
                </span>
              </button>

              {currentQType === 'mcq' && (
                <button
                  type="button"
                  disabled={user.inventory.hintScroll <= 0 || hiddenChoiceIdx !== null}
                  onClick={() => {
                    const wrong = [0, 1, 2].filter((i) => i !== currentQuestion.correctIndex);
                    setUser(dataService.consumeInventoryItem(user, 'hintScroll'));
                    setHiddenChoiceIdx(wrong[0]);
                  }}
                  className="skeuo-btn skeuo-btn-parchment px-3.5 py-2 text-xs"
                >
                  <ScrollText className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>
                    {t.useHintScroll} ({user.inventory.hintScroll})
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Question Input Area by Type */}
          {currentQType === 'essay' ? (
            <form onSubmit={handleSubmitEssay} className="space-y-3">
              <textarea
                rows={3}
                required
                disabled={isQuestionAnswered}
                value={essayAnswer}
                onChange={(e) => setEssayAnswer(e.target.value)}
                placeholder={
                  lang === 'ar' ? 'اكتب إجابتك هنا...' : 'Type your answer here...'
                }
                className="w-full skeuo-inset rounded-2xl p-4 text-sm sm:text-base font-bold outline-none resize-none"
              />
              {!isQuestionAnswered && (
                <button
                  type="submit"
                  className="skeuo-btn skeuo-btn-maroon w-full py-3 text-sm"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#FAE084]" />
                  <span>{lang === 'ar' ? 'تأكيد الإجابة' : 'Submit Answer'}</span>
                </button>
              )}
              {essaySubmitted && currentQuestion.correctAnswerAr && (
                <div className="skeuo-inset rounded-xl p-3 text-xs font-bold">
                  <span className="text-[#5C162E] dark:text-[#FAE084]">
                    {lang === 'ar' ? 'الإجابة النموذجية:' : 'Model Answer:'}{' '}
                  </span>
                  <span>
                    {lang === 'ar'
                      ? currentQuestion.correctAnswerAr
                      : currentQuestion.correctAnswerEn || currentQuestion.correctAnswerAr}
                  </span>
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-3">
              {(currentQType === 'true_false'
                ? lang === 'ar'
                  ? ['صح', 'خطأ']
                  : ['True', 'False']
                : lang === 'ar'
                  ? currentQuestion.choicesAr
                  : currentQuestion.choicesEn
              ).map((choiceText, idx) => {
                if (hiddenChoiceIdx === idx) return null;
                const answered = isQuestionAnswered;
                const isCorrect = idx === currentQuestion.correctIndex;
                const isSelected = idx === selectedChoice;

                let btnClass = 'skeuo-btn-parchment text-start justify-between';
                if (answered) {
                  if (isCorrect) {
                    btnClass = 'bg-emerald-700 text-white border border-emerald-400 justify-between';
                  } else if (isSelected) {
                    btnClass = 'bg-rose-800 text-white border border-rose-400 justify-between';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectChoice(idx)}
                    className={`skeuo-btn w-full px-4 py-3.5 text-sm sm:text-base font-bold ${btnClass}`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-full skeuo-brass text-[#2C1A0E] text-xs font-black flex items-center justify-center shrink-0">
                        {currentQType === 'true_false' ? (idx === 0 ? '✓' : '✗') : choiceLetters[idx]}
                      </span>
                      <span>{choiceText}</span>
                    </span>
                    {answered && isCorrect && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                    {answered && isSelected && !isCorrect && (
                      <XCircle className="w-5 h-5 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {isQuestionAnswered && (
            <div className="skeuo-leather rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-sm font-black text-[#FAE084]">
                  {isTimedOut
                    ? t.timeUp
                    : currentQType === 'essay'
                      ? essayIsCorrect
                        ? t.correctAnswer
                        : t.wrongAnswer
                      : selectedChoice === currentQuestion.correctIndex
                        ? t.correctAnswer
                        : t.wrongAnswer}
                </div>
                <p className="text-xs text-[#E8DCC8]">
                  {lang === 'ar'
                    ? currentQuestion.explanationAr
                    : currentQuestion.explanationEn}
                </p>
              </div>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="skeuo-btn skeuo-btn-gold px-6 py-2.5 text-sm shrink-0"
              >
                {qIndex < stage.questions.length - 1 ? t.nextQuestion : t.finishStage}
              </button>
            </div>
          )}
        </section>
      )}

      {/* 4. RESULTS */}
      {phase === 'results' && summary && (
        <section className="skeuo-parchment skeuo-stitched rounded-[2rem] p-6 sm:p-8 text-center space-y-6">
          <div className="w-20 h-20 rounded-full skeuo-brass flex items-center justify-center mx-auto">
            <Trophy className="w-10 h-10 text-[#2C1A0E]" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-[#5C162E] dark:text-[#FAE084]">
            {t.stageCompleteTitle}
          </h2>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 max-w-lg mx-auto">
            <div className="skeuo-inset rounded-2xl p-2.5 sm:p-4">
              <div className="text-[10px] sm:text-xs font-bold text-[#7C6055]">{t.accuracy}</div>
              <div className="text-lg sm:text-2xl font-black text-[#5C162E] dark:text-[#FAE084]">
                {summary.percentage}%
              </div>
            </div>
            <div className="skeuo-inset rounded-2xl p-2.5 sm:p-4">
              <div className="text-[10px] sm:text-xs font-bold text-[#7C6055]">{t.pointsEarned}</div>
              <div className="text-lg sm:text-2xl font-black text-emerald-700 dark:text-emerald-400">
                +{summary.pointsAwarded}
              </div>
            </div>
            <div className="skeuo-inset rounded-2xl p-2.5 sm:p-4">
              <div className="text-[10px] sm:text-xs font-bold text-[#7C6055]">{t.talentsEarned}</div>
              <div className="text-lg sm:text-2xl font-black text-[#B58D1E] dark:text-[#FAE084]">
                +{summary.talentsAwarded}
              </div>
            </div>
          </div>

          {summary.witnessJustUnlocked && (
            <div className="skeuo-maroon-panel rounded-2xl p-4 max-w-lg mx-auto flex items-center justify-center gap-3 text-sm font-extrabold text-[#FAE084]">
              <Sparkles className="w-5 h-5 shrink-0" />
              <span>
                {t.witnessUnlocked} (
                {lang === 'ar' ? stage.witness.nameAr : stage.witness.nameEn})
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3">
            {stage.isBoss && (
              <button
                type="button"
                onClick={() => setPhase('chest')}
                className="skeuo-btn skeuo-btn-gold px-6 py-3.5 text-sm animate-pulse-brass"
              >
                <Coins className="w-4 h-4" />
                <span>{t.proceedToChest}</span>
              </button>
            )}
            {stage.id === 43 && (
              <button
                type="button"
                onClick={() => {
                  setFinaleModalOpen(true);
                  navigate('/status');
                }}
                className="skeuo-btn skeuo-btn-gold px-6 py-3.5 text-sm"
              >
                <Award className="w-4 h-4" />
                <span>{t.finaleHubBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/map')}
              className="skeuo-btn skeuo-btn-maroon px-6 py-3.5 text-sm"
            >
              {t.backToMap}
            </button>
          </div>
        </section>
      )}

      {phase === 'chest' && <TreasureChestGame onFinish={() => navigate('/map')} />}

      {/* Report Question Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <form
            onSubmit={handleSubmitReport}
            className="skeuo-parchment skeuo-stitched w-full max-w-md rounded-3xl p-6 space-y-4"
          >
            <h3 className="text-lg font-black text-[#5C162E] dark:text-[#FAE084]">
              {t.reportQuestionBtn}
            </h3>
            <textarea
              rows={3}
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder={
                lang === 'ar' ? 'اكتب ملاحظتك حول هذا السؤال...' : 'Describe the issue...'
              }
              className="w-full skeuo-inset rounded-xl p-3 text-sm outline-none resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="skeuo-btn skeuo-btn-parchment px-4 py-2 text-xs"
              >
                {t.close}
              </button>
              <button type="submit" className="skeuo-btn skeuo-btn-maroon px-4 py-2 text-xs">
                {t.sendMsgBtn}
              </button>
            </div>
          </form>
        </div>
      )}

      {reportToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 skeuo-maroon-panel px-5 py-2.5 rounded-2xl text-xs font-black text-[#FAE084]">
          {t.reportSent}
        </div>
      )}

      <DailyReadingModal stage={readingOpen ? stage : null} onClose={() => setReadingOpen(false)} />
    </main>
  );
};
