import type { CurrencyConfig } from '../types/models';
import { DEFAULT_CURRENCIES } from '../constants/currencies';

const BURMESE_DIGITS = ['၀', '၁', '၂', '၃', '၄', '၅', '၆', '၇', '၈', '၉'] as const;

/**
 * Converts ASCII digits (0-9) in a string to Myanmar Unicode digits (၀-၉).
 */
export function toBurmeseNumerals(input: string): string {
  return input.replace(/[0-9]/g, (digit) => BURMESE_DIGITS[Number(digit)] ?? digit);
}

/**
 * Converts Myanmar Unicode digits (၀-၉) back to ASCII digits (0-9) for numeric parsing.
 */
export function fromBurmeseNumerals(input: string): string {
  return input.replace(/[၀-၉]/g, (ch) => {
    const idx = BURMESE_DIGITS.indexOf(ch as (typeof BURMESE_DIGITS)[number]);
    return idx >= 0 ? String(idx) : ch;
  });
}

/**
 * Finds currency metadata by code, falling back to a sensible 2-decimal config.
 */
export function getCurrencyConfig(
  code: string,
  currencies: CurrencyConfig[] = DEFAULT_CURRENCIES
): CurrencyConfig {
  const found = currencies.find((c) => c.code.toUpperCase() === code.toUpperCase());
  if (found) return found;
  return {
    code: code.toUpperCase(),
    name: code.toUpperCase(),
    symbol: code.toUpperCase(),
    decimals: code.toUpperCase() === 'MMK' || code.toUpperCase() === 'JPY' ? 0 : 2,
    position: code.toUpperCase() === 'MMK' ? 'suffix' : 'prefix',
  };
}

/**
 * Parses a decimal string or number into exact integer minor units without floating-point drift.
 * E.g. parseMajorToMinor("19.99", 2) === 1999; parseMajorToMinor("12,500", 0) === 12500.
 */
export function parseMajorToMinor(input: string | number, decimals: number): number {
  const normalized = fromBurmeseNumerals(String(input)).replace(/,/g, '').trim();
  if (!normalized) return 0;

  const isNegative = normalized.startsWith('-');
  const unsigned = normalized.replace(/^[+-]/, '');
  if (!/^\d*(\.\d*)?$/.test(unsigned) || unsigned === '' || unsigned === '.') {
    return NaN;
  }

  const [wholePart = '0', fracPart = ''] = unsigned.split('.');
  const paddedFrac = (fracPart + '0'.repeat(decimals + 1)).slice(0, decimals + 1);
  const keptFrac = decimals > 0 ? paddedFrac.slice(0, decimals) : '';
  const roundDigit = Number(paddedFrac.charAt(decimals) || '0');

  const baseDigits = `${wholePart || '0'}${keptFrac}`;
  let minor = Number.parseInt(baseDigits, 10);
  if (Number.isNaN(minor)) return NaN;
  if (roundDigit >= 5) {
    minor += 1;
  }

  return isNegative ? -minor : minor;
}

/**
 * Converts integer minor units to a major-unit number (for chart series or inputs).
 */
export function minorToMajorNumber(minor: number, decimals: number): number {
  if (decimals <= 0) return Math.round(minor);
  return minor / 10 ** decimals;
}

/**
 * Converts integer minor units to a plain editable input string (without thousand separators).
 */
export function minorToInputString(minor: number, decimals: number): string {
  if (decimals <= 0) return String(Math.round(minor));
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(Math.round(minor));
  const factor = 10 ** decimals;
  const whole = Math.floor(abs / factor);
  const frac = String(abs % factor).padStart(decimals, '0');
  return `${sign}${whole}.${frac}`;
}

/**
 * Converts an amount in `fromCurrency` integer minor units to `baseCurrency` integer minor units
 * using BigInt scaled arithmetic so floating-point precision errors never occur.
 *
 * `exchangeRate` is units of base major per 1 unit of foreign major (e.g., 4500 MMK per 1 USD).
 */
export function convertToBaseMinor(
  originalMinor: number,
  fromDecimals: number,
  exchangeRate: number,
  baseDecimals: number
): number {
  if (!Number.isFinite(originalMinor) || !Number.isFinite(exchangeRate) || exchangeRate < 0) {
    return 0;
  }
  // Scale exchange rate to 1e8 precision as an integer
  const RATE_SCALE = 100_000_000n;
  const rateScaled = BigInt(Math.round(exchangeRate * 100_000_000));
  const origBig = BigInt(Math.round(originalMinor));
  const baseFactor = 10n ** BigInt(Math.max(0, baseDecimals));
  const fromFactor = 10n ** BigInt(Math.max(0, fromDecimals));

  const numerator = origBig * rateScaled * baseFactor;
  const denominator = RATE_SCALE * fromFactor;

  // Half-up rounding in BigInt
  const absNum = numerator < 0n ? -numerator : numerator;
  const quotient = absNum / denominator;
  const remainder = absNum % denominator;
  const rounded = remainder * 2n >= denominator ? quotient + 1n : quotient;

  return Number(numerator < 0n ? -rounded : rounded);
}

export interface FormatMoneyOptions {
  burmeseNumerals?: boolean;
  showSign?: boolean;
  /** If true, abbreviates large numbers (e.g. 1.2M Ks) for compact chart axis labels. */
  compact?: boolean;
}

/**
 * Formats integer minor units according to the currency's display rules:
 * - MMK: "12,500 Ks" (0 decimals, suffix)
 * - Other currencies: 2 decimals (or currency.decimals) with symbol/code.
 */
export function formatMoney(
  minor: number,
  currencyCode: string,
  currencies: CurrencyConfig[] = DEFAULT_CURRENCIES,
  options: FormatMoneyOptions = {}
): string {
  const cfg = getCurrencyConfig(currencyCode, currencies);
  const { burmeseNumerals = false, showSign = false, compact = false } = options;

  const isNegative = minor < 0;
  const absMajor = Math.abs(minorToMajorNumber(minor, cfg.decimals));

  let formattedNumber: string;
  if (compact && absMajor >= 1000) {
    formattedNumber = new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(absMajor);
  } else {
    formattedNumber = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals,
    }).format(absMajor);
  }

  const signPrefix = isNegative ? '-' : showSign && minor > 0 ? '+' : '';

  let result: string;
  if (cfg.position === 'suffix') {
    result = `${signPrefix}${formattedNumber} ${cfg.symbol}`;
  } else {
    result = `${signPrefix}${cfg.symbol}${formattedNumber}`;
  }

  return burmeseNumerals ? toBurmeseNumerals(result) : result;
}

/**
 * Computes percentage change from previous to current period.
 * Returns null when previous is 0 and comparison % is undefined.
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}

/**
 * Computes budget usage percentage (0..Infinity), rounded to 1 decimal place.
 */
export function budgetUsagePercent(spentMinor: number, limitMinor: number): number {
  if (limitMinor <= 0) return spentMinor > 0 ? 100 : 0;
  return Math.round((spentMinor / limitMinor) * 1000) / 10;
}
