import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  getTelegramColorScheme,
  subscribeTelegramThemeChange,
  syncTelegramChromeColors,
} from '../lib/telegram';
import type { ResolvedTheme, ThemeMode } from '../types';

const STORAGE_KEY = 'salestore_theme_mode';

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  autoDetectedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'auto') {
      return raw;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'auto';
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<ThemeMode>(readStoredMode);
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
      localStorage.setItem(STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage access errors
    }
  };

  const value = useMemo(
    () => ({
      mode,
      resolvedTheme,
      autoDetectedTheme,
      setMode,
    }),
    [mode, resolvedTheme, autoDetectedTheme]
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
