import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ApprovalGate } from './components/ApprovalGate';
import { BottomNav } from './components/BottomNav';
import { FinaleHubModal } from './components/FinaleHubModal';
import { OnboardingModal } from './components/OnboardingModal';
import { MessageAdminModal, TasksModal } from './components/TasksAndMessagesModals';
import { TeamChatModal } from './components/TeamChatModal';
import { TopHeader } from './components/TopHeader';
import { AppProvider } from './contexts/AppContext';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { LandingPage } from './pages/LandingPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { MapPage } from './pages/MapPage';
import { StagePlayPage } from './pages/StagePlayPage';
import { StatusPage } from './pages/StatusPage';
import { StorePage } from './pages/StorePage';

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
          <TopHeader />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/auth" element={<AuthPage />} />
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
          <BottomNav />
          <OnboardingModal />
          <TasksModal />
          <MessageAdminModal />
          <TeamChatModal />
          <FinaleHubModal />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
