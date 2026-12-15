import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Eye,
  FolderOpen,
  Gamepad2,
  Gift,
  GraduationCap,
  Home,
  LogIn,
  LogOut,
  MessageCircle,
  Moon,
  Shield,
  Sun,
  Trophy,
  User,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { useSeason } from '../contexts/SeasonContext';

export const TopHeader: React.FC = () => {
  const { lang, setLang, theme, toggleTheme, authProfile, signOut } = useApp();
  const { eyeComfort, setEyeComfort } = useSeason();
  const location = useLocation();
  const navigate = useNavigate();

  const navLinks = [
    { to: '/', labelAr: 'الرئيسية', labelEn: 'Home', icon: Home },
    { to: '/devotion', labelAr: 'التأمل اليومي', labelEn: 'Devotion', icon: Sun },
    { to: '/bible', labelAr: 'الكتاب المقدس', labelEn: 'Bible', icon: BookOpen },
    { to: '/lessons', labelAr: 'الدروس', labelEn: 'Lessons', icon: GraduationCap },
    { to: '/library', labelAr: 'المكتبة', labelEn: 'Library', icon: FolderOpen },
    { to: '/games', labelAr: 'الألعاب', labelEn: 'Games', icon: Gamepad2 },
    { to: '/chat', labelAr: 'الدردشة', labelEn: 'Chat', icon: MessageCircle },
    { to: '/events', labelAr: 'الفعاليات', labelEn: 'Events', icon: Calendar },
    { to: '/marathon', labelAr: 'الماراثون', labelEn: 'Marathon', icon: Trophy },
    { to: '/rewards', labelAr: 'المكافآت', labelEn: 'Rewards', icon: Gift },
    { to: '/profile', labelAr: 'حسابي', labelEn: 'Profile', icon: User },
    { to: '/admin', labelAr: 'الإدارة', labelEn: 'Admin', icon: Shield },
  ];

  return (
    <header className="sticky top-0 z-40 px-2.5 sm:px-4 pt-2.5 pb-1">
      <div className="mx-auto max-w-6xl skeuo-parchment skeuo-stitched rounded-2xl px-3 sm:px-4 py-2 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full p-0.5 skeuo-brass shrink-0 overflow-hidden">
              <img
                src="/logo.png"
                alt="عيلة درس الكتاب"
                className="w-full h-full rounded-full object-cover bg-[#FAF6F0]"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="text-sm sm:text-base font-black text-[#5C162E] dark:text-[#FAE084] truncate">
                {lang === 'ar' ? 'عيلة درس الكتاب' : 'Bible Study Family'}
              </div>
              <div className="text-[10px] font-bold text-[#7C6055] dark:text-[#D7C3AE] hidden sm:block">
                {lang === 'ar' ? 'منصة النمو الروحي والشركة' : 'Spiritual Growth & Fellowship'}
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEyeComfort(!eyeComfort)}
              className={`skeuo-btn w-8 h-8 rounded-xl p-0 ${
                eyeComfort ? 'skeuo-btn-gold' : 'skeuo-btn-parchment'
              }`}
              title={lang === 'ar' ? 'وضع القراءة المريحة' : 'Eye Comfort Mode'}
            >
              <Eye className="w-4 h-4 text-[#5C162E] dark:text-[#FAE084]" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="skeuo-btn skeuo-btn-parchment w-8 h-8 rounded-xl p-0"
              title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FAE084]" />
              ) : (
                <Moon className="w-4 h-4 text-[#5C162E]" />
              )}
            </button>

            <div className="skeuo-inset rounded-full p-0.5 flex items-center text-[11px] font-extrabold">
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-2 py-0.5 rounded-full cursor-pointer ${
                  lang === 'ar' ? 'skeuo-btn-maroon text-white' : ''
                }`}
              >
                AR
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2 py-0.5 rounded-full cursor-pointer ${
                  lang === 'en' ? 'skeuo-btn-maroon text-white' : ''
                }`}
              >
                EN
              </button>
            </div>

            {authProfile ? (
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  navigate('/');
                }}
                className="skeuo-btn skeuo-btn-parchment px-2.5 py-1.5 text-xs"
                title={lang === 'ar' ? 'تسجيل خروج' : 'Sign Out'}
              >
                <LogOut className="w-3.5 h-3.5 text-[#5C162E] dark:text-[#FAE084]" />
                <span className="hidden sm:inline">{authProfile.fullName}</span>
              </button>
            ) : (
              <Link to="/auth" className="skeuo-btn skeuo-btn-maroon px-3 py-1.5 text-xs">
                <LogIn className="w-3.5 h-3.5 text-[#FAE084]" />
                <span>{lang === 'ar' ? 'دخول' : 'Sign In'}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Navigation Bar */}
        <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-[#C9B596]/50 dark:border-[#4C332D]/70">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                  active
                    ? 'skeuo-btn-maroon text-white'
                    : 'text-[#4A3525] dark:text-[#D7C3AE] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? item.labelAr : item.labelEn}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
