import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Compass, Shield, ShoppingBag, Trophy } from 'lucide-react';
import { useApp } from '../contexts/AppContext';

export const BottomNav: React.FC = () => {
  const { user, t } = useApp();
  const location = useLocation();

  if (!user) return null;
  if (location.pathname === '/' || location.pathname.startsWith('/auth') || location.pathname.startsWith('/admin')) {
    return null;
  }

  const tabs = [
    { to: '/map', label: t.tabJourney, icon: Compass, match: ['/map', '/stage'] },
    { to: '/status', label: t.tabStatus, icon: Shield, match: ['/status', '/profile'] },
    { to: '/store', label: t.tabStore, icon: ShoppingBag, match: ['/store'] },
    { to: '/leaderboard', label: t.tabLeaderboard, icon: Trophy, match: ['/leaderboard'] },
  ];

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 px-2.5 sm:px-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-1 pointer-events-none">
      <div className="mx-auto max-w-2xl pointer-events-auto">
        <div className="skeuo-leather skeuo-stitched rounded-2xl p-1 sm:p-1.5 grid grid-cols-4 gap-1 sm:gap-1.5 shadow-2xl">
          {tabs.map((tab) => {
            const active = tab.match.some((m) => location.pathname.startsWith(m));
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 px-1 rounded-xl text-[10px] sm:text-xs font-black transition-all active:translate-y-0.5 min-w-0 ${
                  active
                    ? 'skeuo-brass text-[#2C1A0E] shadow-md'
                    : 'text-[#E8DCC8] hover:bg-white/5'
                }`}
              >
                <Icon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span className="truncate max-w-full">{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
