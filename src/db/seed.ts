import { db } from './database';
import { DEFAULT_CATEGORIES, buildSeedCategories } from '../constants/defaultCategories';
import {
  DEFAULT_BASE_CURRENCY,
  DEFAULT_CURRENCIES,
  DEFAULT_EXCHANGE_RATES,
} from '../constants/currencies';
import { LOCAL_USER_ID, type AppSettings } from '../types/models';

export const SETTINGS_RECORD_ID = 'app-settings';

export function buildDefaultSettings(nowISO: string = new Date().toISOString()): AppSettings {
  return {
    id: SETTINGS_RECORD_ID,
    userId: LOCAL_USER_ID,
    language: 'en',
    theme: 'system',
    baseCurrency: DEFAULT_BASE_CURRENCY,
    currencies: DEFAULT_CURRENCIES.map((c) => ({ ...c })),
    defaultRates: { ...DEFAULT_EXCHANGE_RATES },
    lockTimeoutMinutes: 5,
    burmeseNumerals: false,
    sampleDataLoaded: false,
    updatedAt: nowISO,
  };
}

let seedPromise: Promise<void> | null = null;

/**
 * Ensures initial settings and default categories exist in IndexedDB.
 * Safe to call multiple times concurrently (e.g. React StrictMode double mount).
 */
export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const now = new Date().toISOString();
    await db.transaction('rw', db.settings, db.categories, async () => {
      const existingSettings = await db.settings.get(SETTINGS_RECORD_ID);
      if (!existingSettings) {
        await db.settings.put(buildDefaultSettings(now));
      }

      const categoryCount = await db.categories.count();
      if (categoryCount === 0 && DEFAULT_CATEGORIES.length > 0) {
        await db.categories.bulkPut(buildSeedCategories(now));
      }
    });
  })().finally(() => {
    seedPromise = null;
  });

  return seedPromise;
}
