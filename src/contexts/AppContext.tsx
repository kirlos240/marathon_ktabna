import React, { createContext, useContext, useEffect, useState } from 'react';
import { getT } from '../i18n/translations';
import { dataService } from '../services/dataService';
import { AdminMessage, AppConfig, Language, Stage, ThemeMode, User } from '../types/models';

interface AppContextValue {
  user: User | null;
  setUser: (user: User | null) => void;
  config: AppConfig;
  setConfig: (cfg: AppConfig) => void;
  refreshConfig: () => void;
  stages: Stage[];
  refreshStages: () => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  lang: Language;
  setLang: (lang: Language) => void;
  t: ReturnType<typeof getT>;
  previewUnlockAll: boolean;
  setPreviewUnlockAll: (val: boolean) => void;
  onboardingOpen: boolean;
  setOnboardingOpen: (val: boolean) => void;
  tasksModalOpen: boolean;
  setTasksModalOpen: (val: boolean) => void;
  messageModalOpen: boolean;
  setMessageModalOpen: (val: boolean) => void;
  finaleModalOpen: boolean;
  setFinaleModalOpen: (val: boolean) => void;
  teamChatModalOpen: boolean;
  setTeamChatModalOpen: (val: boolean) => void;
  messages: AdminMessage[];
  refreshMessages: () => void;
  logout: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<User | null>(() => dataService.getCurrentUser());
  const [config, setConfigState] = useState<AppConfig>(() => dataService.getConfig());
  const [stages, setStages] = useState<Stage[]>(() => dataService.getStages());
  const [theme, setTheme] = useState<ThemeMode>(() => dataService.getTheme());
  const [lang, setLangState] = useState<Language>(() => dataService.getLanguage());
  const [previewUnlockAll, setPreviewUnlockAllState] = useState<boolean>(() =>
    dataService.getPreviewUnlockAll()
  );

  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(false);
  const [tasksModalOpen, setTasksModalOpen] = useState<boolean>(false);
  const [messageModalOpen, setMessageModalOpen] = useState<boolean>(false);
  const [finaleModalOpen, setFinaleModalOpen] = useState<boolean>(false);
  const [teamChatModalOpen, setTeamChatModalOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<AdminMessage[]>(() => dataService.getMessages());

  useEffect(() => {
    void dataService.hydrateFromSupabase().then((hydrated) => {
      if (!hydrated) return;
      setConfigState(dataService.getConfig());
      setStages(dataService.getStages());
      setMessages(dataService.getMessages());
      const current = dataService.getCurrentUser();
      if (current) setUserState(current);
    });
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    dataService.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    root.lang = lang;
    dataService.setLanguage(lang);
  }, [lang]);

  useEffect(() => {
    if (config.customBgUrl) {
      document.body.style.backgroundImage = `url(${config.customBgUrl})`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundAttachment = 'fixed';
    } else {
      document.body.style.backgroundImage = '';
    }
  }, [config.customBgUrl]);

  const setUser = (nextUser: User | null) => {
    setUserState(nextUser);
  };

  const setConfig = (nextConfig: AppConfig) => {
    dataService.saveConfig(nextConfig);
    setConfigState(nextConfig);
  };

  const refreshConfig = () => {
    setConfigState(dataService.getConfig());
  };

  const refreshStages = () => {
    setStages(dataService.getStages());
  };

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const setLang = (nextLang: Language) => {
    setLangState(nextLang);
  };

  const setPreviewUnlockAll = (val: boolean) => {
    setPreviewUnlockAllState(val);
    dataService.setPreviewUnlockAll(val);
  };

  const refreshMessages = () => {
    setMessages(dataService.getMessages());
  };

  const logout = () => {
    dataService.logout();
    setUserState(null);
  };

  const t = getT(lang);

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        config,
        setConfig,
        refreshConfig,
        stages,
        refreshStages,
        theme,
        toggleTheme,
        lang,
        setLang,
        t,
        previewUnlockAll,
        setPreviewUnlockAll,
        onboardingOpen,
        setOnboardingOpen,
        tasksModalOpen,
        setTasksModalOpen,
        messageModalOpen,
        setMessageModalOpen,
        finaleModalOpen,
        setFinaleModalOpen,
        teamChatModalOpen,
        setTeamChatModalOpen,
        messages,
        refreshMessages,
        logout,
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
