import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { AuthProfile, authService, MemberSession } from '../services/authService';

const MEMBER_STORAGE_KEY = 'bsf_member_session_v1';

export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';

interface AppContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  authProfile: AuthProfile | null;
  authLoading: boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
  currentMember: MemberSession | null;
  setCurrentMember: (m: MemberSession | null) => void;
  refreshMember: () => Promise<void>;
  signOutMember: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() =>
    localStorage.getItem('bsf_lang_v1') === 'en' ? 'en' : 'ar'
  );
  const [theme, setTheme] = useState<ThemeMode>(() =>
    localStorage.getItem('bsf_theme_v1') === 'dark' ? 'dark' : 'light'
  );
  const [authProfile, setAuthProfile] = useState<AuthProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentMember, setCurrentMemberState] = useState<MemberSession | null>(() => {
    try {
      const raw = localStorage.getItem(MEMBER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as MemberSession) : null;
    } catch {
      return null;
    }
  });

  const setCurrentMember = (m: MemberSession | null) => {
    setCurrentMemberState(m);
    if (m) {
      localStorage.setItem(MEMBER_STORAGE_KEY, JSON.stringify(m));
    } else {
      localStorage.removeItem(MEMBER_STORAGE_KEY);
    }
  };

  const refreshMember = async () => {
    if (!currentMember?.id) return;
    const latest = await authService.refreshMemberStatus(currentMember.id);
    if (latest) setCurrentMember(latest);
  };

  const signOutMember = () => {
    setCurrentMember(null);
  };

  const refreshAuth = async () => {
    if (!supabase) {
      setAuthProfile(null);
      setAuthLoading(false);
      return;
    }
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      setAuthProfile(null);
      setAuthLoading(false);
      return;
    }
    const prof = await authService.fetchProfileAndRole(data.user.id, data.user.email || '');
    setAuthProfile(prof);
    setAuthLoading(false);
  };

  useEffect(() => {
    void refreshAuth();
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void refreshAuth();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    localStorage.setItem('bsf_lang_v1', lang);
  }, [lang]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('bsf_theme_v1', theme);
  }, [theme]);

  const signOut = async () => {
    await authService.signOut();
    setAuthProfile(null);
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang: setLangState,
        theme,
        toggleTheme: () => setTheme((p) => (p === 'light' ? 'dark' : 'light')),
        authProfile,
        authLoading,
        refreshAuth,
        signOut,
        currentMember,
        setCurrentMember,
        refreshMember,
        signOutMember,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
