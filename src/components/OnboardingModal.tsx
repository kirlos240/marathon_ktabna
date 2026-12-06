import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Coins, Compass, Flame, ShieldCheck, Timer, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const OnboardingModal: React.FC = () => {
  const { onboardingOpen, setOnboardingOpen, t, lang, user, setUser } = useApp();
  const [step, setStep] = useState(0);

  if (!onboardingOpen) return null;

  const steps = t.onboardingSteps;
  const icons = [Compass, Timer, Flame, Coins];
  const StepIcon = icons[step] || Compass;

  const handleClose = () => {
    setOnboardingOpen(false);
    setStep(0);
    if (user && !user.onboardingSeen) {
      setUser({ ...user, onboardingSeen: true });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs">
      <div className="skeuo-parchment skeuo-stitched w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl p-5 sm:p-6 relative animate-in fade-in zoom-in-95 duration-200">
        <div className="flex justify-end -mb-4">
          <button
            type="button"
            onClick={handleClose}
            className="skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-full p-0 relative z-10"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Header Seal */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-16 h-16 rounded-full skeuo-wax-seal flex items-center justify-center mb-3">
            <StepIcon className="w-8 h-8 text-[#FAE084]" />
          </div>
          <h2 className="text-xl font-black text-[#5C162E] dark:text-[#F3DA84] skeuo-emboss-light">
            {t.onboardingTitle}
          </h2>
          <div className="flex items-center gap-2 mt-2">
            {steps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStep(i)}
                className={`h-2.5 rounded-full transition-all cursor-pointer ${
                  i === step
                    ? 'w-8 skeuo-brass'
                    : 'w-2.5 bg-[#C9B596] dark:bg-[#4C332D]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step Content Plaque */}
        <div className="skeuo-inset rounded-2xl p-5 text-center mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full skeuo-brass text-xs font-extrabold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              {step + 1} / {steps.length}
            </span>
          </div>
          <h3 className="text-lg font-extrabold text-[#3E2723] dark:text-[#F5EBD9] mb-2">
            {steps[step].title}
          </h3>
          <p className="text-sm leading-relaxed text-[#5A3E35] dark:text-[#D7C3AE]">
            {steps[step].desc}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="skeuo-btn skeuo-btn-parchment px-4 py-2.5 text-[13px]"
          >
            {lang === 'ar' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            <span>{t.onboardingPrev}</span>
          </button>

          {step < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
              className="skeuo-btn skeuo-btn-maroon px-6 py-2.5 text-[14px]"
            >
              <span>{t.onboardingNext}</span>
              {lang === 'ar' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              className="skeuo-btn skeuo-btn-gold px-6 py-2.5 text-[14px]"
            >
              <span>{t.onboardingFinish}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
