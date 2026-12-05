import { describe, expect, it } from 'vitest';
import {
  computeExpenseCategoryBreakdown,
  computeIncomeExpenseTrend,
  computeMonthlyBudgetStatuses,
  computePeriodSummary,
} from './analytics';
import type { Budget, Category, CurrencyConfig, Transaction } from '../types/models';

const mmkConfig: CurrencyConfig = {
  code: 'MMK',
  name: 'Myanmar Kyat',
  symbol: 'Ks',
  decimals: 0,
  position: 'suffix',
};

const catsMap = new Map<string, Category>([
  [
    'cat-food',
    {
      id: 'cat-food',
      userId: 'local-user',
      type: 'expense',
      nameEn: 'Food & Dining',
      nameMy: 'အစားအသောက်',
      icon: 'utensils',
      color: '#f97316',
      archived: false,
      sortOrder: 1,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
  ],
  [
    'cat-transport',
    {
      id: 'cat-transport',
      userId: 'local-user',
      type: 'expense',
      nameEn: 'Transport',
      nameMy: 'သွားလာစရိတ်',
      icon: 'car',
      color: '#3b82f6',
      archived: false,
      sortOrder: 2,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
  ],
]);

const txs: Transaction[] = [
  {
    id: '1',
    userId: 'local-user',
    type: 'income',
    originalAmount: 1000000,
    currency: 'MMK',
    exchangeRate: 1,
    baseAmount: 1000000,
    categoryId: 'cat-salary',
    date: '2026-12-01',
    note: '',
    tags: [],
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  },
  {
    id: '2',
    userId: 'local-user',
    type: 'expense',
    originalAmount: 85000,
    currency: 'MMK',
    exchangeRate: 1,
    baseAmount: 85000,
    categoryId: 'cat-food',
    date: '2026-12-05',
    note: '',
    tags: [],
    createdAt: '2026-12-05T00:00:00Z',
    updatedAt: '2026-12-05T00:00:00Z',
  },
  {
    id: '3',
    userId: 'local-user',
    type: 'expense',
    originalAmount: 25000,
    currency: 'MMK',
    exchangeRate: 1,
    baseAmount: 25000,
    categoryId: 'cat-transport',
    date: '2026-12-05',
    note: '',
    tags: [],
    createdAt: '2026-12-05T00:00:00Z',
    updatedAt: '2026-12-05T00:00:00Z',
  },
  {
    id: '4',
    userId: 'local-user',
    type: 'expense',
    originalAmount: 50000,
    currency: 'MMK',
    exchangeRate: 1,
    baseAmount: 50000,
    categoryId: 'cat-food',
    date: '2026-11-15',
    note: '',
    tags: [],
    createdAt: '2026-11-15T00:00:00Z',
    updatedAt: '2026-11-15T00:00:00Z',
  },
];

describe('analytics utilities', () => {
  it('computes period summary and previous-period percentage deltas', () => {
    const summary = computePeriodSummary(txs, 'month', '2026-12-05');
    expect(summary.incomeBase).toBe(1000000);
    expect(summary.expenseBase).toBe(110000);
    expect(summary.netBase).toBe(890000);
    expect(summary.prevExpenseBase).toBe(50000);
    expect(summary.expenseDeltaPct).toBe(120);
    expect(summary.incomeDeltaPct).toBeNull();
  });

  it('computes sorted expense breakdown by category', () => {
    const breakdown = computeExpenseCategoryBreakdown(
      txs,
      catsMap,
      '2026-12-01',
      '2026-12-31',
      'en',
      mmkConfig
    );
    expect(breakdown).toHaveLength(2);
    expect(breakdown[0]?.categoryId).toBe('cat-food');
    expect(breakdown[0]?.amountBase).toBe(85000);
    expect(breakdown[1]?.categoryId).toBe('cat-transport');
  });

  it('builds 31 daily points for December month trend and 12 monthly points for year trend', () => {
    const monthTrend = computeIncomeExpenseTrend(txs, 'month', '2026-12-05', 'en', mmkConfig);
    expect(monthTrend).toHaveLength(31);
    expect(monthTrend[0]?.income).toBe(1000000);
    expect(monthTrend[4]?.expense).toBe(110000);

    const yearTrend = computeIncomeExpenseTrend(txs, 'year', '2026-12-05', 'en', mmkConfig);
    expect(yearTrend).toHaveLength(12);
    expect(yearTrend[10]?.expense).toBe(50000);
    expect(yearTrend[11]?.expense).toBe(110000);
  });

  it('computes budget progress and 80%/100% health states', () => {
    const budgets: Budget[] = [
      {
        id: 'b1',
        userId: 'local-user',
        categoryId: 'cat-food',
        monthKey: '2026-12',
        monthlyLimitBase: 100000,
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
      {
        id: 'b2',
        userId: 'local-user',
        categoryId: 'cat-transport',
        monthKey: '2026-12',
        monthlyLimitBase: 20000,
        createdAt: '2026-12-01T00:00:00Z',
        updatedAt: '2026-12-01T00:00:00Z',
      },
    ];

    const statuses = computeMonthlyBudgetStatuses(budgets, txs, catsMap, '2026-12');
    expect(statuses[0]?.category?.id).toBe('cat-transport');
    expect(statuses[0]?.health).toBe('over');
    expect(statuses[0]?.percentUsed).toBe(125);
    expect(statuses[1]?.category?.id).toBe('cat-food');
    expect(statuses[1]?.health).toBe('warning');
    expect(statuses[1]?.percentUsed).toBe(85);
  });
});
