import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Coins, HelpCircle, LogOut, Moon, Shield, Sparkles, Sun } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const TopHeader: React.FC = () => {
  const { user, config, theme, toggleTheme, lang, setLang, t, setOnboardingOpen, logout } = useApp();
  const navigate = useNavigate();

  const logoSrc = config.customLogoUrl || '/logo.png';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 px-3 pt-2.5 pb-1">
      <div className="mx-auto max-w-5xl">
        <div className="skeuo-parchment skeuo-stitched rounded-2xl px-3.5 py-2 flex items-center justify-between gap-2">
          {/* Start side (Right in RTL): Small circular logo + embossed title */}
          <Link to={user ? '/map' : '/'} className="flex items-center gap-2.5 group shrink-0">
            <div className="w-10 h-10 rounded-full p-0.5 skeuo-brass shrink-0 overflow-hidden transition-transform group-hover:scale-105">
              <img
                src={logoSrc}
                alt={t.appFamily}
                className="w-full h-full rounded-full object-cover bg-[#F5EFE6]"
              />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-[16px] sm:text-[18px] font-black text-[#5C162E] dark:text-[#F3DA84] skeuo-emboss-light">
                {t.appName}
              </span>
              <span className="text-[10px] font-bold text-[#7C6055] dark:text-[#D7C3AE] hidden sm:block">
                {t.appFamily}
              </span>
            </div>
          </Link>

          {/* End side (Left in RTL): Balance + Help + Crescent Dark/Light Switch + Dual-Pill AR|EN */}
          <div className="flex items-center gap-2 shrink-0">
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
              onClick={() => setOnboardingOpen(true)}
              className="skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-xl p-0"
              title={t.onboardingTitle}
              aria-label={t.onboardingTitle}
            >
              <HelpCircle className="w-4 h-4 text-[#5C162E] dark:text-[#F3DA84]" />
            </button>

            {/* Tactile Crescent Dark/Light Mode Switch */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Dark or Light Mode"
              className="skeuo-inset relative w-14 h-8 rounded-full p-1 flex items-center cursor-pointer"
              title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center transition-transform duration-200 ${
                  theme === 'dark'
                    ? 'skeuo-brass ltr:translate-x-6 rtl:-translate-x-6'
                    : 'skeuo-btn-maroon text-[#FAE084] translate-x-0'
                }`}
              >
                {theme === 'dark' ? (
                  <Moon className="w-3.5 h-3.5 text-[#2C1A0E] fill-[#2C1A0E]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#FAE084]" />
                )}
              </span>
            </button>

            {/* Dual-Pill Language Switch (AR | EN) */}
            <div className="skeuo-inset rounded-full p-0.5 flex items-center" role="group">
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-2.5 py-1 rounded-full text-[12px] font-extrabold transition-all cursor-pointer ${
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
                className={`px-2.5 py-1 rounded-full text-[12px] font-extrabold transition-all cursor-pointer ${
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
                className="skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-xl p-0"
                title={t.navLogout}
                aria-label={t.navLogout}
              >
                <LogOut className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#F3DA84]" />
              </button>
            ) : (
              <Link
                to="/admin"
                className="hidden sm:inline-flex skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-xl p-0"
                title={t.ctaAdmin}
                aria-label={t.ctaAdmin}
              >
                <Shield className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#F3DA84]" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
