import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  Eye,
  FolderOpen,
  Gamepad2,
  Gift,
  GraduationCap,
  Home,
  LogIn,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Shield,
  Sun,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useSeason } from '../contexts/SeasonContext';

export const TopHeader: React.FC = () => {
  const { lang, setLang, theme, toggleTheme, authProfile, signOut, currentMember, signOutMember } = useApp();
  const { eyeComfort, setEyeComfort } = useSeason();
  const location = useLocation();
  const navigate = useNavigate();

  const [moreOpen, setMoreOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const primaryLinks = [
    { to: '/', labelAr: 'الرئيسية', labelEn: 'Home', icon: Home },
    { to: '/bible', labelAr: 'الكتاب المقدس', labelEn: 'Bible', icon: BookOpen },
    { to: '/devotion', labelAr: 'التأمل اليومي', labelEn: 'Devotion', icon: Sun },
    { to: '/marathon', labelAr: 'الماراثون', labelEn: 'Marathon', icon: Trophy },
    { to: '/lessons', labelAr: 'الدروس', labelEn: 'Lessons', icon: GraduationCap },
  ];

  const secondaryLinks = [
    { to: '/library', labelAr: 'المكتبة', labelEn: 'Library', icon: FolderOpen },
    { to: '/games', labelAr: 'الألعاب', labelEn: 'Games', icon: Gamepad2 },
    { to: '/chat', labelAr: 'الدردشة', labelEn: 'Chat', icon: MessageCircle },
    { to: '/events', labelAr: 'الفعاليات', labelEn: 'Events', icon: Calendar },
    { to: '/rewards', labelAr: 'المكافآت', labelEn: 'Rewards', icon: Gift },
    { to: '/profile', labelAr: 'حسابي', labelEn: 'Profile', icon: User },
  ];

  const allLinks = [...primaryLinks, ...secondaryLinks];
  const isLoggedIn = Boolean(authProfile || currentMember);

  const handleLogout = async () => {
    if (authProfile) await signOut();
    if (currentMember) signOutMember();
    setDrawerOpen(false);
    navigate('/auth');
  };

  return (
    <>
      <header className="sticky top-0 z-40 px-2.5 sm:px-4 pt-[max(0.625rem,env(safe-area-inset-top))] pb-1">
        <div className="mx-auto max-w-7xl skeuo-parchment skeuo-stitched rounded-2xl px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden skeuo-btn w-10 h-10 rounded-xl p-0 flex items-center justify-center touch-manipulation"
            >
              <Menu className="w-5 h-5 text-[#5C162E] dark:text-[#FAE084]" />
            </button>

            <Link to="/" className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-full p-0.5 skeuo-brass shrink-0 overflow-hidden">
                <img src="/logo.png" alt="عيلة درس الكتاب" className="w-full h-full rounded-full object-cover bg-[#FAF6F0]" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-sm sm:text-base font-black text-[#5C162E] dark:text-[#FAE084] truncate">
                  {lang === 'ar' ? 'عيلة درس الكتاب' : 'Bible Study Family'}
                </div>
              </div>
            </Link>
          </div>

          <nav className="hidden lg:flex items-center gap-1">
            {primaryLinks.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition ${
                    active ? 'bg-[#5C162E] text-white shadow' : 'text-[#4A3525] dark:text-[#FAF6F0] hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                </Link>
              );
            })}

            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((p) => !p)}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap text-[#4A3525] dark:text-[#FAF6F0] hover:bg-black/5 dark:hover:bg-white/10"
              >
                <span>{lang === 'ar' ? 'المزيد' : 'More'}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {moreOpen && (
                <div
                  onMouseLeave={() => setMoreOpen(false)}
                  className="absolute top-full mt-1.5 end-0 w-44 rounded-2xl bg-white dark:bg-[#241418] border border-[#D4AF37]/40 shadow-xl p-1.5 space-y-1 z-50"
                >
                  {secondaryLinks.map((item) => {
                    const Icon = item.icon;
                    const active = location.pathname === item.to;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setMoreOpen(false)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold ${
                          active ? 'bg-[#5C162E] text-white' : 'hover:bg-black/5 dark:hover:bg-white/10'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              to="/admin"
              className={`inline-flex items-center gap-1 px-2.5 sm:px-3 min-h-[38px] rounded-xl text-xs font-black whitespace-nowrap ${
                location.pathname.startsWith('/admin')
                  ? 'bg-[#D4AF37] text-[#2D1B15]'
                  : 'bg-[#5C162E]/10 dark:bg-[#D4AF37]/20 text-[#5C162E] dark:text-[#FAE084]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{lang === 'ar' ? 'الإدارة' : 'Admin'}</span>
            </Link>

            <button
              type="button"
              onClick={() => setEyeComfort(!eyeComfort)}
              title={lang === 'ar' ? 'وضع القراءة المريحة' : 'Eye Comfort'}
              className={`skeuo-btn w-9 h-9 rounded-xl p-0 flex items-center justify-center ${eyeComfort ? 'ring-2 ring-[#D4AF37]' : ''}`}
            >
              <Eye className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={lang === 'ar' ? 'تبديل المظهر' : 'Toggle Theme'}
              className="skeuo-btn w-9 h-9 rounded-xl p-0 flex items-center justify-center"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              className="skeuo-btn px-2.5 h-9 rounded-xl text-xs font-black"
            >
              {lang === 'ar' ? 'EN' : 'AR'}
            </button>

            {isLoggedIn ? (
              <button
                type="button"
                onClick={handleLogout}
                className="skeuo-btn px-2.5 h-9 rounded-xl text-xs font-bold inline-flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{lang === 'ar' ? 'خروج' : 'Out'}</span>
              </button>
            ) : (
              <Link
                to="/auth"
                className="px-3 h-9 rounded-xl bg-[#5C162E] text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'دخول' : 'Sign In'}</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-[#FAF6F0] dark:bg-[#1E1014] p-4 space-y-3 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-[#D4AF37]/30">
              <span className="font-black text-sm text-[#5C162E] dark:text-[#FAE084]">
                {lang === 'ar' ? 'القائمة الرئيسية' : 'Navigation'}
              </span>
              <button type="button" onClick={() => setDrawerOpen(false)} className="p-2 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1">
              {allLinks.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm font-bold ${
                      active ? 'bg-[#5C162E] text-white' : 'hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                  </Link>
                );
              })}
              <Link
                to="/admin"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm font-black bg-[#D4AF37]/20 text-[#5C162E] dark:text-[#FAE084]"
              >
                <Shield className="w-4 h-4" />
                <span>{lang === 'ar' ? 'لوحة الإدارة' : 'Admin Dashboard'}</span>
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
