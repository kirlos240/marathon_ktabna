import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SeasonalAtmosphere } from './components/SeasonalAtmosphere';
import { TopHeader } from './components/TopHeader';
import { AppProvider } from './contexts/AppContext';
import { SeasonProvider } from './contexts/SeasonContext';
import { AdminCompleteSetupPage } from './pages/AdminCompleteSetupPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { BiblePage } from './pages/BiblePage';
import { ChatPage } from './pages/ChatPage';
import { DevotionPage } from './pages/DevotionPage';
import { EventsPage } from './pages/EventsPage';
import { GamesPage } from './pages/GamesPage';
import { HomePage } from './pages/HomePage';
import { LessonsPage } from './pages/LessonsPage';
import { LibraryPage } from './pages/LibraryPage';
import { MarathonPage } from './pages/MarathonPage';
import { ProfilePage } from './pages/ProfilePage';
import { RewardsPage } from './pages/RewardsPage';

function DeveloperFooter() {
  return (
    <footer className="px-4 pt-3 pb-6 flex justify-center">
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
                <Route path="/" element={<HomePage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/devotion" element={<DevotionPage />} />
                <Route path="/bible" element={<BiblePage />} />
                <Route path="/lessons" element={<LessonsPage />} />
                <Route path="/library" element={<LibraryPage />} />
                <Route path="/games" element={<GamesPage />} />
                <Route path="/chat" element={<ChatPage />} />
                <Route path="/events" element={<EventsPage />} />
                <Route path="/marathon" element={<MarathonPage />} />
                <Route path="/rewards" element={<RewardsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin/complete-setup" element={<AdminCompleteSetupPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
            <DeveloperFooter />
          </SeasonalAtmosphere>
        </BrowserRouter>
      </SeasonProvider>
    </AppProvider>
  );
}

export default App;
