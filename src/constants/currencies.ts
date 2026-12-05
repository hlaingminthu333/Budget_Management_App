import type { CurrencyConfig } from '../types/models';

export const DEFAULT_BASE_CURRENCY = 'MMK';

export const DEFAULT_CURRENCIES: CurrencyConfig[] = [
  { code: 'MMK', name: 'Myanmar Kyat', symbol: 'Ks', decimals: 0, position: 'suffix' },
  { code: 'USD', name: 'US Dollar', symbol: '$', decimals: 2, position: 'prefix' },
  { code: 'THB', name: 'Thai Baht', symbol: '฿', decimals: 2, position: 'prefix' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', decimals: 2, position: 'prefix' },
  { code: 'EUR', name: 'Euro', symbol: '€', decimals: 2, position: 'prefix' },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', decimals: 2, position: 'prefix' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', decimals: 0, position: 'prefix' },
];

/**
 * Default units of MMK per 1 unit of foreign currency.
 * Users can override these in Settings at any time; works 100% offline.
 */
export const DEFAULT_EXCHANGE_RATES: Record<string, number> = {
  MMK: 1,
  USD: 4500,
  THB: 130,
  SGD: 3350,
  EUR: 4850,
  CNY: 620,
  JPY: 30,
};
