import { transactionRepository } from '../db/repositories';
import type { AppSettings } from '../types/models';

/**
 * Future-ready interface so an optional online rate provider can be plugged in later
 * without changing UI components. Currently operates 100% offline.
 */
export interface IExchangeRateService {
  resolveSuggestedRate(currencyCode: string, settings: AppSettings): Promise<number>;
}

export const exchangeRateService: IExchangeRateService = {
  async resolveSuggestedRate(currencyCode: string, settings: AppSettings): Promise<number> {
    const code = currencyCode.toUpperCase();
    if (code === settings.baseCurrency.toUpperCase()) {
      return 1;
    }

    // Prefer the most recent rate actually used in a saved transaction for this currency
    const lastUsed = await transactionRepository.getLatestRateForCurrency(code);
    if (lastUsed && lastUsed > 0) {
      return lastUsed;
    }

    // Fall back to user-configured default rate in Settings
    const configured = settings.defaultRates[code];
    if (configured && configured > 0) {
      return configured;
    }

    return 1;
  },
};
