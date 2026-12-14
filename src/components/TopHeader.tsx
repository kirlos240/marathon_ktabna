import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Coins, Eye, HelpCircle, LogOut, Moon, Shield, Sparkles, Sun } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useSeason } from '../contexts/SeasonContext';

export const TopHeader: React.FC = () => {
  const { user, config, theme, toggleTheme, lang, setLang, t, setOnboardingOpen, logout } = useApp();
  const { eyeComfort, setEyeComfort } = useSeason();
  const navigate = useNavigate();

  const logoSrc = config.customLogoUrl || '/logo.png';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 px-2.5 sm:px-3 pt-2 sm:pt-2.5 pb-1">
      <div className="mx-auto max-w-5xl">
        <div className="skeuo-parchment skeuo-stitched rounded-2xl px-2.5 sm:px-3.5 py-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 sm:gap-2">
            {/* Start side (Right in RTL): Small circular logo + embossed title */}
            <Link to={user ? '/map' : '/'} className="flex items-center gap-2 sm:gap-2.5 group min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full p-0.5 skeuo-brass shrink-0 overflow-hidden transition-transform group-hover:scale-105">
                <img
                  src={logoSrc}
                  alt={t.appFamily}
                  className="w-full h-full rounded-full object-cover bg-[#F5EFE6]"
                />
              </div>
              <div className="flex flex-col leading-tight min-w-0">
                <span className="text-sm sm:text-[18px] font-black text-[#5C162E] dark:text-[#F3DA84] skeuo-emboss-light truncate">
                  {t.appName}
                </span>
                <span className="text-[10px] font-bold text-[#7C6055] dark:text-[#D7C3AE] hidden sm:block truncate">
                  {t.appFamily}
                </span>
              </div>
            </Link>

            {/* End side (Left in RTL): Balance + Help + Crescent Dark/Light Switch + Dual-Pill AR|EN */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {user && (
                <div className="hidden sm:flex items-center gap-1.5">
                  <Link
                    to="/store"
                    className="skeuo-inset rounded-xl px-2.5 py-1 flex items-center gap-1.5 text-xs font-extrabold text-[#3E2723] dark:text-[#FAE084]"
                    title={t.talentsPlural}
                  >
                    <span className="w-4 h-4 rounded-full skeuo-coin inline-flex items-center justify-center">
                      <Coins className="w-2.5 h-2.5 text-[#3E2723]" />
                    </span>
                    <span>{user.talents}</span>
                  </Link>
                  <div
                    className="skeuo-inset rounded-xl px-2.5 py-1 flex items-center gap-1 text-xs font-extrabold text-[#5C162E] dark:text-[#F5EBD9]"
                    title={t.score}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>{user.points}</span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setEyeComfort(!eyeComfort)}
                className={`skeuo-btn w-7 h-7 sm:w-8 sm:h-8 rounded-xl p-0 ${
                  eyeComfort ? 'skeuo-btn-gold' : 'skeuo-btn-parchment'
                }`}
                title={lang === 'ar' ? 'وضع القراءة المريحة' : 'Eye Comfort Mode'}
                aria-label="Eye Comfort Mode"
              >
                <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5C162E] dark:text-[#F3DA84]" />
              </button>

              <button
                type="button"
                onClick={() => setOnboardingOpen(true)}
                className="skeuo-btn skeuo-btn-parchment w-7 h-7 sm:w-8 sm:h-8 rounded-xl p-0"
                title={t.onboardingTitle}
                aria-label={t.onboardingTitle}
              >
                <HelpCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#5C162E] dark:text-[#F3DA84]" />
              </button>

              {/* Tactile Crescent Dark/Light Mode Switch */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle Dark or Light Mode"
                className="skeuo-inset relative w-12 sm:w-14 h-7 sm:h-8 rounded-full p-1 flex items-center cursor-pointer"
                title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
              >
                <span
                  className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center transition-transform duration-200 ${
                    theme === 'dark'
                      ? 'skeuo-brass ltr:translate-x-5 sm:ltr:translate-x-6 rtl:-translate-x-5 sm:rtl:-translate-x-6'
                      : 'skeuo-btn-maroon text-[#FAE084] translate-x-0'
                  }`}
                >
                  {theme === 'dark' ? (
                    <Moon className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#2C1A0E] fill-[#2C1A0E]" />
                  ) : (
                    <Sun className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FAE084]" />
                  )}
                </span>
              </button>

              {/* Dual-Pill Language Switch (AR | EN) */}
              <div className="skeuo-inset rounded-full p-0.5 flex items-center" role="group">
                <button
                  type="button"
                  onClick={() => setLang('ar')}
                  className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-[12px] font-extrabold transition-all cursor-pointer ${
                    lang === 'ar'
                      ? 'skeuo-btn-maroon text-white'
                      : 'text-[#5A3E35] dark:text-[#D7C3AE]'
                  }`}
                >
                  AR
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-[12px] font-extrabold transition-all cursor-pointer ${
                    lang === 'en'
                      ? 'skeuo-btn-maroon text-white'
                      : 'text-[#5A3E35] dark:text-[#D7C3AE]'
                  }`}
                >
                  EN
                </button>
              </div>

              {user ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="skeuo-btn skeuo-btn-parchment w-7 h-7 sm:w-8 sm:h-8 rounded-xl p-0"
                  title={t.navLogout}
                  aria-label={t.navLogout}
                >
                  <LogOut className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#F3DA84]" />
                </button>
              ) : (
                <Link
                  to="/admin"
                  className="inline-flex skeuo-btn skeuo-btn-parchment w-7 h-7 sm:w-8 sm:h-8 rounded-xl p-0"
                  title={t.ctaAdmin}
                  aria-label={t.ctaAdmin}
                >
                  <Shield className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#F3DA84]" />
                </Link>
              )}
            </div>
          </div>

          {/* Mobile compact player stats bar */}
          {user && (
            <div className="flex sm:hidden items-center justify-between gap-2 pt-1.5 border-t border-[#C9B596]/50 dark:border-[#4C332D]/70 text-[11px] font-extrabold">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="truncate text-[#5C162E] dark:text-[#FAE084]">{user.name}</span>
                <span className="skeuo-brass px-1.5 py-0.5 rounded text-[9px] font-black shrink-0" dir="ltr">
                  {user.playerCode}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <Link
                  to="/store"
                  className="skeuo-inset rounded-lg px-2 py-0.5 flex items-center gap-1 text-[#3E2723] dark:text-[#FAE084]"
                >
                  <Coins className="w-3 h-3 text-[#D4AF37]" />
                  <span>{user.talents}</span>
                </Link>
                <div className="skeuo-inset rounded-lg px-2 py-0.5 flex items-center gap-1 text-[#5C162E] dark:text-[#F5EBD9]">
                  <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                  <span>{user.points}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
