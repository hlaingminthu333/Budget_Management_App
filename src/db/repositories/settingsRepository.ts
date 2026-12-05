import { db } from '../database';
import { buildDefaultSettings, ensureDatabaseSeeded, SETTINGS_RECORD_ID } from '../seed';
import { buildSeedCategories } from '../../constants/defaultCategories';
import { LOCAL_USER_ID, type AppSettings } from '../../types/models';

export interface ISettingsRepository {
  get(): Promise<AppSettings>;
  update(patch: Partial<Omit<AppSettings, 'id' | 'userId'>>): Promise<AppSettings>;
  resetAllData(): Promise<AppSettings>;
}

export const settingsRepository: ISettingsRepository = {
  async get(): Promise<AppSettings> {
    await ensureDatabaseSeeded();
    const record = await db.settings.get(SETTINGS_RECORD_ID);
    return record ?? buildDefaultSettings();
  },

  async update(patch: Partial<Omit<AppSettings, 'id' | 'userId'>>): Promise<AppSettings> {
    await ensureDatabaseSeeded();
    const current = (await db.settings.get(SETTINGS_RECORD_ID)) ?? buildDefaultSettings();
    const updated: AppSettings = {
      ...current,
      ...patch,
      id: SETTINGS_RECORD_ID,
      userId: LOCAL_USER_ID,
      updatedAt: new Date().toISOString(),
    };
    await db.settings.put(updated);
    return updated;
  },

  async resetAllData(): Promise<AppSettings> {
    const now = new Date().toISOString();
    const freshSettings = buildDefaultSettings(now);
    await db.transaction(
      'rw',
      [
        db.transactions,
        db.categories,
        db.budgets,
        db.goals,
        db.goalContributions,
        db.recurringRules,
        db.settings,
      ],
      async () => {
        await db.transactions.clear();
        await db.categories.clear();
        await db.budgets.clear();
        await db.goals.clear();
        await db.goalContributions.clear();
        await db.recurringRules.clear();
        await db.settings.clear();

        await db.settings.put(freshSettings);
        await db.categories.bulkPut(buildSeedCategories(now));
      }
    );
    return freshSettings;
  },
};
