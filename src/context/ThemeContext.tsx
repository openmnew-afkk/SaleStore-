import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  getTelegramColorScheme,
  subscribeTelegramThemeChange,
  syncTelegramChromeColors,
} from '../lib/telegram';
import type { ResolvedTheme, ThemeMode } from '../types';

const THEME_STORAGE_KEY = 'prizma_theme_mode';
const SNOW_STORAGE_KEY = 'prizma_snow_enabled';

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  autoDetectedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
  snowEnabled: boolean;
  toggleSnow: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredMode(): ThemeMode {
  try {
    const raw =
      localStorage.getItem(THEME_STORAGE_KEY) ||
      localStorage.getItem('giftdrop_theme_mode') ||
      localStorage.getItem('salestore_theme_mode');
    if (raw === 'light' || raw === 'dark' || raw === 'auto') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'auto';
}

function readStoredSnow(): boolean {
  try {
    const raw =
      localStorage.getItem(SNOW_STORAGE_KEY) ??
      localStorage.getItem('giftdrop_snow_enabled');
    if (raw === 'false') return false;
  } catch {
    // Ignore storage access errors
  }
  return true;
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>(readStoredMode);
  const [snowEnabled, setSnowEnabled] = useState<boolean>(readStoredSnow);
  const [autoDetectedTheme, setAutoDetectedTheme] = useState<ResolvedTheme>(() =>
    getTelegramColorScheme()
  );

  useEffect(() => {
    const updateDetected = () => {
      setAutoDetectedTheme(getTelegramColorScheme());
    };

    const unsubscribeTg = subscribeTelegramThemeChange((scheme) => {
      setAutoDetectedTheme(scheme);
    });

    const mediaQuery =
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    mediaQuery?.addEventListener('change', updateDetected);

    return () => {
      unsubscribeTg();
      mediaQuery?.removeEventListener('change', updateDetected);
    };
  }, []);

  const resolvedTheme: ResolvedTheme =
    mode === 'auto' ? autoDetectedTheme : mode;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
    syncTelegramChromeColors(resolvedTheme);
  }, [resolvedTheme]);

  const setMode = (nextMode: ThemeMode) => {
    setModeState(nextMode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage access errors
    }
  };

  const toggleSnow = () => {
    setSnowEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SNOW_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  const value = useMemo(
    () => ({
      mode,
      resolvedTheme,
      autoDetectedTheme,
      setMode,
      snowEnabled,
      toggleSnow,
    }),
    [mode, resolvedTheme, autoDetectedTheme, snowEnabled]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}
