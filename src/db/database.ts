import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  Budget,
  Category,
  Goal,
  GoalContribution,
  RecurringRule,
  Transaction,
} from '../types/models';

export const DB_NAME = 'KyatKeeperDB';
export const CURRENT_SCHEMA_VERSION = 1;

/**
 * Local IndexedDB database powered by Dexie.
 * Keep all schema changes versioned from day one so existing user data upgrades safely.
 */
export class KyatKeeperDB extends Dexie {
  transactions!: Table<Transaction, string>;
  categories!: Table<Category, string>;
  budgets!: Table<Budget, string>;
  goals!: Table<Goal, string>;
  goalContributions!: Table<GoalContribution, string>;
  recurringRules!: Table<RecurringRule, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super(DB_NAME);

    this.version(1).stores({
      transactions:
        'id, userId, type, currency, categoryId, date, recurringRuleId, createdAt, [userId+date], [userId+categoryId]',
      categories: 'id, userId, type, archived, sortOrder, [userId+type]',
      budgets: 'id, userId, categoryId, monthKey, [userId+monthKey], [userId+categoryId+monthKey]',
      goals: 'id, userId, completed, createdAt',
      goalContributions: 'id, userId, goalId, date, createdAt, [userId+goalId]',
      recurringRules: 'id, userId, active, frequency, startDate',
      settings: 'id, userId',
    });

    /*
     * Example future migration:
     * this.version(2).stores({
     *   wallets: 'id, userId, name, currency',
     * }).upgrade(async (tx) => {
     *   // migrate existing records
     * });
     */
  }
}

export const db = new KyatKeeperDB();
