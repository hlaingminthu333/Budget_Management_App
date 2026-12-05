import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useSettings } from './SettingsContext';
import { generateSalt, hashPin, verifyPin } from '../utils/crypto';

interface LockContextValue {
  isPinConfigured: boolean;
  isLocked: boolean;
  unlockWithPin: (pin: string) => Promise<boolean>;
  lockNow: () => void;
  setPin: (newPin: string) => Promise<void>;
  disablePin: () => Promise<void>;
  resetForgotPinAndClearData: () => Promise<void>;
}

const LockContext = createContext<LockContextValue | null>(null);

export function LockProvider({ children }: { children: React.ReactNode }) {
  const { settings, loading, updateSettings, resetAllData } = useSettings();
  const isPinConfigured = Boolean(settings.pinHash && settings.pinSalt);

  const [isLocked, setIsLocked] = useState(false);
  const initialLockCheckedRef = useRef(false);
  const lastActiveTimestampRef = useRef<number>(Date.now());
  const hiddenAtRef = useRef<number | null>(null);

  // Lock immediately on initial startup if PIN is configured
  useEffect(() => {
    if (loading || initialLockCheckedRef.current) return;
    initialLockCheckedRef.current = true;
    if (isPinConfigured) {
      setIsLocked(true);
    }
  }, [loading, isPinConfigured]);

  // Unlock automatically if PIN gets disabled
  useEffect(() => {
    if (!isPinConfigured && isLocked) {
      setIsLocked(false);
    }
  }, [isPinConfigured, isLocked]);

  // Track user interaction & visibility changes for inactivity timeout
  useEffect(() => {
    if (!isPinConfigured) return;

    const markActive = () => {
      lastActiveTimestampRef.current = Date.now();
    };

    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
    events.forEach((ev) => window.addEventListener(ev, markActive, { passive: true }));

    const handleVisibilityChange = () => {
      const timeoutMs = settings.lockTimeoutMinutes * 60 * 1000;
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
      } else if (document.visibilityState === 'visible') {
        const hiddenAt = hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (timeoutMs === 0) {
          setIsLocked(true);
        } else if (hiddenAt && Date.now() - hiddenAt >= timeoutMs) {
          setIsLocked(true);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    const intervalId = window.setInterval(() => {
      const timeoutMinutes = settings.lockTimeoutMinutes;
      if (timeoutMinutes <= 0) return;
      const elapsed = Date.now() - lastActiveTimestampRef.current;
      if (elapsed >= timeoutMinutes * 60 * 1000) {
        setIsLocked(true);
      }
    }, 15_000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActive));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [isPinConfigured, settings.lockTimeoutMinutes]);

  const unlockWithPin = useCallback(
    async (pin: string) => {
      if (!settings.pinSalt || !settings.pinHash) return true;
      const ok = await verifyPin(pin, settings.pinSalt, settings.pinHash);
      if (ok) {
        lastActiveTimestampRef.current = Date.now();
        setIsLocked(false);
      }
      return ok;
    },
    [settings.pinSalt, settings.pinHash]
  );

  const lockNow = useCallback(() => {
    if (isPinConfigured) {
      setIsLocked(true);
    }
  }, [isPinConfigured]);

  const setPin = useCallback(
    async (newPin: string) => {
      const salt = generateSalt();
      const hash = await hashPin(newPin, salt);
      await updateSettings({ pinSalt: salt, pinHash: hash });
      lastActiveTimestampRef.current = Date.now();
    },
    [updateSettings]
  );

  const disablePin = useCallback(async () => {
    await updateSettings({ pinSalt: undefined, pinHash: undefined });
    setIsLocked(false);
  }, [updateSettings]);

  const resetForgotPinAndClearData = useCallback(async () => {
    await resetAllData();
    setIsLocked(false);
  }, [resetAllData]);

  return (
    <LockContext.Provider
      value={{
        isPinConfigured,
        isLocked,
        unlockWithPin,
        lockNow,
        setPin,
        disablePin,
        resetForgotPinAndClearData,
      }}
    >
      {children}
    </LockContext.Provider>
  );
}

export function useLock(): LockContextValue {
  const ctx = useContext(LockContext);
  if (!ctx) {
    throw new Error('useLock must be used inside LockProvider');
  }
  return ctx;
}
