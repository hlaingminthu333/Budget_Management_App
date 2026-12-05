import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AppSettings, ThemeMode } from '../types/models';
import { buildDefaultSettings } from '../db/seed';
import { settingsRepository, transactionRepository } from '../db/repositories';

interface SettingsContextValue {
  settings: AppSettings;
  loading: boolean;
  hasTransactions: boolean;
  resolvedTheme: 'light' | 'dark';
  updateSettings: (patch: Partial<Omit<AppSettings, 'id' | 'userId'>>) => Promise<AppSettings>;
  refreshSettings: () => Promise<void>;
  resetAllData: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function resolveSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyThemeToDom(mode: ThemeMode): 'light' | 'dark' {
  const effective = mode === 'system' ? resolveSystemTheme() : mode;
  const root = document.documentElement;
  if (effective === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', effective === 'dark' ? '#0f172a' : '#0d9488');
  }

  return effective;
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => buildDefaultSettings());
  const [loading, setLoading] = useState(true);
  const [hasTransactions, setHasTransactions] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    applyThemeToDom('system')
  );

  const refreshSettings = useCallback(async () => {
    const [loaded, txCount] = await Promise.all([
      settingsRepository.get(),
      transactionRepository.count(),
    ]);
    setSettings(loaded);
    setHasTransactions(txCount > 0);
    setResolvedTheme(applyThemeToDom(loaded.theme));
    document.documentElement.lang = loaded.language;
  }, []);

  useEffect(() => {
    void refreshSettings().finally(() => setLoading(false));
  }, [refreshSettings]);

  // Listen to OS color-scheme changes when theme is set to 'system'
  useEffect(() => {
    if (settings.theme !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      setResolvedTheme(applyThemeToDom('system'));
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [settings.theme]);

  // Sync <html lang> whenever language changes
  useEffect(() => {
    document.documentElement.lang = settings.language;
  }, [settings.language]);

  const updateSettings = useCallback(
    async (patch: Partial<Omit<AppSettings, 'id' | 'userId'>>) => {
      const updated = await settingsRepository.update(patch);
      setSettings(updated);
      if (patch.theme) {
        setResolvedTheme(applyThemeToDom(updated.theme));
      }
      if (patch.language) {
        document.documentElement.lang = updated.language;
      }
      return updated;
    },
    []
  );

  const resetAllData = useCallback(async () => {
    const fresh = await settingsRepository.resetAllData();
    setSettings(fresh);
    setHasTransactions(false);
    setResolvedTheme(applyThemeToDom(fresh.theme));
    document.documentElement.lang = fresh.language;
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        loading,
        hasTransactions,
        resolvedTheme,
        updateSettings,
        refreshSettings,
        resetAllData,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
