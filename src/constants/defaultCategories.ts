import type { Category } from '../types/models';
import { LOCAL_USER_ID } from '../types/models';

export interface SeedCategoryDef {
  id: string;
  type: 'expense' | 'income';
  nameEn: string;
  nameMy: string;
  icon: string;
  color: string;
  sortOrder: number;
}

export const DEFAULT_CATEGORIES: SeedCategoryDef[] = [
  // Expense categories
  {
    id: 'cat-exp-food',
    type: 'expense',
    nameEn: 'Food & Dining',
    nameMy: 'အစားအသောက်',
    icon: 'utensils',
    color: '#f97316',
    sortOrder: 1,
  },
  {
    id: 'cat-exp-transport',
    type: 'expense',
    nameEn: 'Transport',
    nameMy: 'သွားလာစရိတ်',
    icon: 'car',
    color: '#3b82f6',
    sortOrder: 2,
  },
  {
    id: 'cat-exp-housing',
    type: 'expense',
    nameEn: 'Housing & Rent',
    nameMy: 'အိမ်ငှားခနှင့်နေထိုင်စရိတ်',
    icon: 'home',
    color: '#8b5cf6',
    sortOrder: 3,
  },
  {
    id: 'cat-exp-bills',
    type: 'expense',
    nameEn: 'Bills & Utilities',
    nameMy: 'မီတာခနှင့်အင်တာနက်',
    icon: 'zap',
    color: '#eab308',
    sortOrder: 4,
  },
  {
    id: 'cat-exp-health',
    type: 'expense',
    nameEn: 'Health',
    nameMy: 'ကျန်းမာရေး',
    icon: 'heart-pulse',
    color: '#ef4444',
    sortOrder: 5,
  },
  {
    id: 'cat-exp-education',
    type: 'expense',
    nameEn: 'Education',
    nameMy: 'ပညာရေး',
    icon: 'graduation-cap',
    color: '#06b6d4',
    sortOrder: 6,
  },
  {
    id: 'cat-exp-shopping',
    type: 'expense',
    nameEn: 'Shopping',
    nameMy: 'ဈေးဝယ်ခြင်း',
    icon: 'shopping-bag',
    color: '#ec4899',
    sortOrder: 7,
  },
  {
    id: 'cat-exp-entertainment',
    type: 'expense',
    nameEn: 'Entertainment',
    nameMy: 'ဖျော်ဖြေရေး',
    icon: 'film',
    color: '#a855f7',
    sortOrder: 8,
  },
  {
    id: 'cat-exp-donation',
    type: 'expense',
    nameEn: 'Donation',
    nameMy: 'အလှူအတန်း',
    icon: 'hand-heart',
    color: '#10b981',
    sortOrder: 9,
  },
  {
    id: 'cat-exp-other',
    type: 'expense',
    nameEn: 'Other',
    nameMy: 'အခြားအသုံးစရိတ်',
    icon: 'circle-ellipsis',
    color: '#64748b',
    sortOrder: 10,
  },

  // Income categories
  {
    id: 'cat-inc-salary',
    type: 'income',
    nameEn: 'Salary',
    nameMy: 'လစာ',
    icon: 'briefcase',
    color: '#0d9488',
    sortOrder: 1,
  },
  {
    id: 'cat-inc-bonus',
    type: 'income',
    nameEn: 'Bonus',
    nameMy: 'အပိုဆုကြေး',
    icon: 'award',
    color: '#16a34a',
    sortOrder: 2,
  },
  {
    id: 'cat-inc-side',
    type: 'income',
    nameEn: 'Side Income',
    nameMy: 'အပိုဝင်ငွေ',
    icon: 'laptop',
    color: '#0284c7',
    sortOrder: 3,
  },
  {
    id: 'cat-inc-investment',
    type: 'income',
    nameEn: 'Investment',
    nameMy: 'ရင်းနှီးမြှုပ်နှံမှု',
    icon: 'trending-up',
    color: '#7c3aed',
    sortOrder: 4,
  },
  {
    id: 'cat-inc-gift',
    type: 'income',
    nameEn: 'Gift',
    nameMy: 'လက်ဆောင်',
    icon: 'gift',
    color: '#db2777',
    sortOrder: 5,
  },
  {
    id: 'cat-inc-other',
    type: 'income',
    nameEn: 'Other',
    nameMy: 'အခြားဝင်ငွေ',
    icon: 'plus-circle',
    color: '#64748b',
    sortOrder: 6,
  },
];

export function buildSeedCategories(nowISO: string): Category[] {
  return DEFAULT_CATEGORIES.map((def) => ({
    ...def,
    userId: LOCAL_USER_ID,
    archived: false,
    createdAt: nowISO,
    updatedAt: nowISO,
  }));
}
