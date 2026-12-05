import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TRANSACTION_FILTERS,
  filterAndSortTransactions,
  groupTransactionsByDay,
} from './transactionFilters';
import type { Category, Transaction } from '../types/models';

const sampleCategories = new Map<string, Category>([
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
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ],
  [
    'cat-salary',
    {
      id: 'cat-salary',
      userId: 'local-user',
      type: 'income',
      nameEn: 'Salary',
      nameMy: 'လစာ',
      icon: 'briefcase',
      color: '#0d9488',
      archived: false,
      sortOrder: 1,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ],
]);

const sampleTxs: Transaction[] = [
  {
    id: 'tx-1',
    userId: 'local-user',
    type: 'expense',
    originalAmount: 8500,
    currency: 'MMK',
    exchangeRate: 1,
    baseAmount: 8500,
    categoryId: 'cat-food',
    date: '2026-12-05',
    note: 'Mohinga breakfast',
    tags: ['morning'],
    createdAt: '2026-12-05T02:00:00Z',
    updatedAt: '2026-12-05T02:00:00Z',
  },
  {
    id: 'tx-2',
    userId: 'local-user',
    type: 'income',
    originalAmount: 10000,
    currency: 'USD',
    exchangeRate: 4500,
    baseAmount: 450000,
    categoryId: 'cat-salary',
    date: '2026-12-04',
    note: 'Freelance payout',
    tags: ['work'],
    createdAt: '2026-12-04T08:00:00Z',
    updatedAt: '2026-12-04T08:00:00Z',
  },
  {
    id: 'tx-3',
    userId: 'local-user',
    type: 'expense',
    originalAmount: 15000,
    currency: 'MMK',
    exchangeRate: 1,
    baseAmount: 15000,
    categoryId: 'cat-food',
    date: '2026-12-05',
    note: 'Dinner with family',
    tags: ['family'],
    createdAt: '2026-12-05T12:00:00Z',
    updatedAt: '2026-12-05T12:00:00Z',
  },
];

describe('transaction filtering and grouping', () => {
  it('filters by search query (including Burmese category names and tags)', () => {
    const byTag = filterAndSortTransactions(sampleTxs, sampleCategories, {
      ...DEFAULT_TRANSACTION_FILTERS,
      search: 'family',
    });
    expect(byTag.map((t) => t.id)).toEqual(['tx-3']);

    const byBurmeseCat = filterAndSortTransactions(sampleTxs, sampleCategories, {
      ...DEFAULT_TRANSACTION_FILTERS,
      search: 'လစာ',
    });
    expect(byBurmeseCat.map((t) => t.id)).toEqual(['tx-2']);
  });

  it('filters by type, currency, and date range and sorts by highest baseAmount', () => {
    const result = filterAndSortTransactions(sampleTxs, sampleCategories, {
      ...DEFAULT_TRANSACTION_FILTERS,
      type: 'expense',
      currency: 'MMK',
      fromDate: '2026-12-05',
      sortBy: 'highest',
    });
    expect(result.map((t) => t.id)).toEqual(['tx-3', 'tx-1']);
  });

  it('groups transactions by day with accurate daily income/expense totals', () => {
    const sorted = filterAndSortTransactions(sampleTxs, sampleCategories, DEFAULT_TRANSACTION_FILTERS);
    const groups = groupTransactionsByDay(sorted);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.date).toBe('2026-12-05');
    expect(groups[0]?.expenseBase).toBe(23500);
    expect(groups[1]?.date).toBe('2026-12-04');
    expect(groups[1]?.incomeBase).toBe(450000);
  });
});
