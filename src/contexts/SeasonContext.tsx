import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export type SeasonalTheme = 'regular' | 'christmas' | 'holy_week' | 'easter' | 'custom';

export interface SeasonSettings {
  activeSeason: SeasonalTheme;
  customBgUrl: string;
  overlayOpacity: number;
  timezone: string;
}

interface SeasonContextValue {
  settings: SeasonSettings;
  updateSettings: (patch: Partial<SeasonSettings>) => Promise<void>;
  uploadSeasonalBg: (file: File) => Promise<string | null>;
  effectsEnabled: boolean;
  setEffectsEnabled: (val: boolean) => void;
  eyeComfort: boolean;
  setEyeComfort: (val: boolean) => void;
  fontScale: number;
  setFontScale: (val: number) => void;
}

const STORAGE_KEY = 'bsf_season_settings_v1';
const PREFS_KEY = 'bsf_atmosphere_prefs_v1';

const DEFAULT_SETTINGS: SeasonSettings = {
  activeSeason: 'christmas',
  customBgUrl: '',
  overlayOpacity: 0.45,
  timezone: 'Africa/Cairo',
};

const SeasonContext = createContext<SeasonContextValue | undefined>(undefined);

export const SeasonProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SeasonSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<SeasonSettings>) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [effectsEnabled, setEffectsEnabledState] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? (JSON.parse(raw) as { effectsEnabled?: boolean }).effectsEnabled !== false : true;
    } catch {
      return true;
    }
  });

  const [eyeComfort, setEyeComfortState] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? Boolean((JSON.parse(raw) as { eyeComfort?: boolean }).eyeComfort) : false;
    } catch {
      return false;
    }
  });

  const [fontScale, setFontScaleState] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      return raw ? Number((JSON.parse(raw) as { fontScale?: number }).fontScale) || 1 : 1;
    } catch {
      return 1;
    }
  });

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    void supabase
      .from('app_settings')
      .select('active_season, custom_bg_url, overlay_opacity, timezone')
      .eq('id', 'default')
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) return;
        const next: SeasonSettings = {
          activeSeason: (data.active_season as SeasonalTheme) || 'christmas',
          customBgUrl: String(data.custom_bg_url || ''),
          overlayOpacity: Number(data.overlay_opacity ?? 0.45),
          timezone: String(data.timezone || 'Africa/Cairo'),
        };
        setSettings(next);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
      });
  }, []);

  useEffect(() => {
    document.documentElement.style.fontSize = `${Math.round(fontScale * 100)}%`;
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ effectsEnabled, eyeComfort, fontScale })
      );
    } catch {
      // ignore
    }
  }, [effectsEnabled, eyeComfort, fontScale]);

  const updateSettings = async (patch: Partial<SeasonSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (isSupabaseConfigured && supabase) {
      await supabase.from('app_settings').upsert({
        id: 'default',
        active_season: next.activeSeason,
        custom_bg_url: next.customBgUrl,
        overlay_opacity: next.overlayOpacity,
        timezone: next.timezone,
      });
    }
  };

  const uploadSeasonalBg = async (file: File): Promise<string | null> => {
    if (isSupabaseConfigured && supabase) {
      const ext = (file.name.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g, '') || 'jpg';
      const path = `seasons/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
      const { error } = await supabase.storage
        .from('seasonal-backgrounds')
        .upload(path, file, { upsert: true, contentType: file.type || 'image/jpeg' });
      if (!error) {
        const { data } = supabase.storage.from('seasonal-backgrounds').getPublicUrl(path);
        if (data?.publicUrl) return data.publicUrl;
      }
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
  };

  return (
    <SeasonContext.Provider
      value={{
        settings,
        updateSettings,
        uploadSeasonalBg,
        effectsEnabled,
        setEffectsEnabled: setEffectsEnabledState,
        eyeComfort,
        setEyeComfort: setEyeComfortState,
        fontScale,
        setFontScale: setFontScaleState,
      }}
    >
      {children}
    </SeasonContext.Provider>
  );
};

export function useSeason() {
  const ctx = useContext(SeasonContext);
  if (!ctx) throw new Error('useSeason must be used inside SeasonProvider');
  return ctx;
}
