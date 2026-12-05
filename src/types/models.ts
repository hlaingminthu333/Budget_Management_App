/** Local single-user identifier; ready for multi-user cloud sync later. */
export const LOCAL_USER_ID = 'local-user';

export type Language = 'en' | 'my';
export type ThemeMode = 'light' | 'dark' | 'system';
export type TransactionType = 'income' | 'expense';
export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type PeriodType = 'day' | 'month' | 'year';

export interface CurrencyConfig {
  code: string;
  name: string;
  symbol: string;
  /** Number of decimal places (0 for MMK/JPY, 2 for USD/THB/SGD/EUR/CNY). */
  decimals: number;
  position: 'prefix' | 'suffix';
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  /** Amount in integer minor units of `currency` (e.g. 12500 for MMK, 1050 for $10.50). */
  originalAmount: number;
  currency: string;
  /** Units of base currency per 1 unit of `currency` (1 if currency === baseCurrency). */
  exchangeRate: number;
  /** Converted amount in integer minor units of base currency, locked at save time. */
  baseAmount: number;
  categoryId: string;
  /** Local date string in YYYY-MM-DD format. */
  date: string;
  note: string;
  tags: string[];
  recurringRuleId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId: string;
  type: TransactionType;
  nameEn: string;
  nameMy: string;
  icon: string;
  color: string;
  archived: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  userId: string;
  categoryId: string;
  /** Calendar month key in YYYY-MM format (runs 1st to end of month). */
  monthKey: string;
  /** Monthly budget limit in integer minor units of base currency. */
  monthlyLimitBase: number;
  createdAt: string;
  updatedAt: string;
}

export interface Goal {
  id: string;
  userId: string;
  name: string;
  /** Target amount in integer minor units of `currency`. */
  targetAmount: number;
  currency: string;
  /** Optional target completion date (YYYY-MM-DD). */
  targetDate?: string;
  icon: string;
  color: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GoalContribution {
  id: string;
  userId: string;
  goalId: string;
  /** Contribution amount in integer minor units of `currency`. */
  amount: number;
  currency: string;
  exchangeRate: number;
  baseAmount: number;
  date: string;
  note: string;
  /** Optional linked expense transaction ID if user chose to record it as an expense too. */
  linkedTransactionId?: string;
  createdAt: string;
}

export interface RecurringRule {
  id: string;
  userId: string;
  type: TransactionType;
  /** Amount in integer minor units of `currency`. */
  amount: number;
  currency: string;
  exchangeRate: number;
  categoryId: string;
  note: string;
  frequency: RecurringFrequency;
  /** Repeat every N units (default 1). */
  interval: number;
  /** YYYY-MM-DD */
  startDate: string;
  /** Optional YYYY-MM-DD */
  endDate?: string;
  /** 1..31 for monthly/yearly rules to handle month-end clamping (e.g. 31st -> 28/29/30). */
  dayOfMonth?: number;
  /** YYYY-MM-DD of the most recent generated occurrence. */
  lastGeneratedDate?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: string;
  userId: string;
  language: Language;
  theme: ThemeMode;
  baseCurrency: string;
  currencies: CurrencyConfig[];
  /** Default exchange rate (base units per 1 foreign unit) keyed by currency code. */
  defaultRates: Record<string, number>;
  pinHash?: string;
  pinSalt?: string;
  /** 0 = immediate on background/resume; otherwise minutes of inactivity. */
  lockTimeoutMinutes: number;
  /** Show Myanmar Unicode numerals when language is 'my'. */
  burmeseNumerals: boolean;
  lastBackupAt?: string;
  sampleDataLoaded: boolean;
  updatedAt: string;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  app: 'KyatKeeper';
  data: {
    settings: AppSettings;
    categories: Category[];
    transactions: Transaction[];
    budgets: Budget[];
    goals: Goal[];
    goalContributions: GoalContribution[];
    recurringRules: RecurringRule[];
  };
}
