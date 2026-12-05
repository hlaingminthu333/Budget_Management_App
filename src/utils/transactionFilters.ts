import type { Category, Language, Transaction, TransactionType } from '../types/models';

export type TransactionSortBy = 'newest' | 'oldest' | 'highest' | 'lowest';

export interface TransactionFilterOptions {
  search: string;
  type: 'all' | TransactionType;
  categoryId: string;
  currency: string;
  fromDate: string;
  toDate: string;
  sortBy: TransactionSortBy;
}

export const DEFAULT_TRANSACTION_FILTERS: TransactionFilterOptions = {
  search: '',
  type: 'all',
  categoryId: 'all',
  currency: 'all',
  fromDate: '',
  toDate: '',
  sortBy: 'newest',
};

export function filterAndSortTransactions(
  transactions: Transaction[],
  categoriesMap: Map<string, Category>,
  filters: TransactionFilterOptions
): Transaction[] {
  const query = filters.search.trim().toLowerCase();

  const filtered = transactions.filter((tx) => {
    if (filters.type !== 'all' && tx.type !== filters.type) return false;
    if (filters.categoryId !== 'all' && tx.categoryId !== filters.categoryId) return false;
    if (filters.currency !== 'all' && tx.currency !== filters.currency) return false;
    if (filters.fromDate && tx.date < filters.fromDate) return false;
    if (filters.toDate && tx.date > filters.toDate) return false;

    if (query) {
      const cat = categoriesMap.get(tx.categoryId);
      const haystack = [
        tx.note,
        tx.currency,
        tx.date,
        ...tx.tags,
        cat?.nameEn ?? '',
        cat?.nameMy ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (filters.sortBy) {
      case 'oldest':
        return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
      case 'highest':
        return b.baseAmount - a.baseAmount || b.date.localeCompare(a.date);
      case 'lowest':
        return a.baseAmount - b.baseAmount || b.date.localeCompare(a.date);
      case 'newest':
      default:
        return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
    }
  });
}

export interface DayGroup {
  date: string;
  items: Transaction[];
  incomeBase: number;
  expenseBase: number;
}

export function groupTransactionsByDay(transactions: Transaction[]): DayGroup[] {
  const groups = new Map<string, DayGroup>();

  for (const tx of transactions) {
    let group = groups.get(tx.date);
    if (!group) {
      group = { date: tx.date, items: [], incomeBase: 0, expenseBase: 0 };
      groups.set(tx.date, group);
    }
    group.items.push(tx);
    if (tx.type === 'income') {
      group.incomeBase += tx.baseAmount;
    } else {
      group.expenseBase += tx.baseAmount;
    }
  }

  return Array.from(groups.values());
}

export function getCategoryDisplayName(
  category: Category | undefined,
  lang: Language
): string {
  if (!category) return '—';
  return lang === 'my' ? category.nameMy || category.nameEn : category.nameEn || category.nameMy;
}
