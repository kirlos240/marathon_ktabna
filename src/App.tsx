import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ApprovalGate } from './components/ApprovalGate';
import { BottomNav } from './components/BottomNav';
import { FinaleHubModal } from './components/FinaleHubModal';
import { OnboardingModal } from './components/OnboardingModal';
import { SeasonalAtmosphere } from './components/SeasonalAtmosphere';
import { MessageAdminModal, TasksModal } from './components/TasksAndMessagesModals';
import { TeamChatModal } from './components/TeamChatModal';
import { TopHeader } from './components/TopHeader';
import { AppProvider, useApp } from './contexts/AppContext';
import { SeasonProvider } from './contexts/SeasonContext';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { BiblePage } from './pages/BiblePage';
import { DevotionPage } from './pages/DevotionPage';
import { LandingPage } from './pages/LandingPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LessonsPage } from './pages/LessonsPage';
import { LibraryPage } from './pages/LibraryPage';
import { MapPage } from './pages/MapPage';
import { StagePlayPage } from './pages/StagePlayPage';
import { StatusPage } from './pages/StatusPage';
import { StorePage } from './pages/StorePage';

function DeveloperFooter() {
  const { user } = useApp();
  const location = useLocation();
  const hasBottomNav =
    Boolean(user) &&
    location.pathname !== '/' &&
    !location.pathname.startsWith('/auth') &&
    !location.pathname.startsWith('/admin');

  return (
    <footer className={`px-4 pt-3 ${hasBottomNav ? 'pb-24' : 'pb-6'} flex justify-center`}>
      <div
        className="skeuo-parchment rounded-2xl px-4 py-2 flex items-center gap-3 shadow-md"
        dir="ltr"
      >
        <div className="bg-white rounded-lg px-2 py-1 border border-[#C9B596]/60 flex items-center justify-center">
          <img
            src="/kirlos-tadros-logo.png"
            alt="Kirlos Tadros"
            className="h-7 w-auto object-contain"
          />
        </div>
        <span className="text-xs sm:text-sm font-black tracking-wide text-[#5C162E] dark:text-[#FAE084]">
          By Kirlos Tadros
        </span>
      </div>
    </footer>
  );
}

export function App() {
  return (
    <AppProvider>
      <SeasonProvider>
        <BrowserRouter>
          <SeasonalAtmosphere>
            <TopHeader />
            <div className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/devotion" element={<DevotionPage />} />
              <Route path="/bible" element={<BiblePage />} />
              <Route path="/lessons" element={<LessonsPage />} />
              <Route path="/library" element={<LibraryPage />} />
              <Route
                path="/map"
                element={
                  <ApprovalGate>
                    <MapPage />
                  </ApprovalGate>
                }
              />
              <Route
                path="/stage/:id"
                element={
                  <ApprovalGate>
                    <StagePlayPage />
                  </ApprovalGate>
                }
              />
              <Route
                path="/status"
                element={
                  <ApprovalGate>
                    <StatusPage />
                  </ApprovalGate>
                }
              />
              <Route
                path="/profile"
                element={
                  <ApprovalGate>
                    <StatusPage />
                  </ApprovalGate>
                }
              />
              <Route
                path="/store"
                element={
                  <ApprovalGate>
                    <StorePage />
                  </ApprovalGate>
                }
              />
              <Route
                path="/leaderboard"
                element={
                  <ApprovalGate>
                    <LeaderboardPage />
                  </ApprovalGate>
                }
              />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
            <DeveloperFooter />
            <BottomNav />
            <OnboardingModal />
            <TasksModal />
            <MessageAdminModal />
            <TeamChatModal />
            <FinaleHubModal />
          </SeasonalAtmosphere>
        </BrowserRouter>
      </SeasonProvider>
    </AppProvider>
  );
}

export default App;
