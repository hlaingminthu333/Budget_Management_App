import { describe, expect, it } from 'vitest';
import {
  budgetUsagePercent,
  convertToBaseMinor,
  formatMoney,
  fromBurmeseNumerals,
  minorToInputString,
  parseMajorToMinor,
  percentChange,
  toBurmeseNumerals,
} from './money';
import { DEFAULT_CURRENCIES } from '../constants/currencies';

describe('money utilities', () => {
  it('parses decimal strings into exact integer minor units without float drift', () => {
    expect(parseMajorToMinor('19.99', 2)).toBe(1999);
    expect(parseMajorToMinor('12,500', 0)).toBe(12500);
    expect(parseMajorToMinor('10.5', 2)).toBe(1050);
    expect(parseMajorToMinor('၁၂,၅၀၀', 0)).toBe(12500);
    expect(parseMajorToMinor('19.995', 2)).toBe(2000);
    expect(parseMajorToMinor('abc', 2)).toBeNaN();
  });

  it('converts minor units to base currency minor units with BigInt precision', () => {
    // 10.50 USD (1050 cents) @ 4500 MMK/USD = 47,250 MMK
    expect(convertToBaseMinor(1050, 2, 4500, 0)).toBe(47250);
    // 100 JPY (0 decimals) @ 30 MMK/JPY = 3,000 MMK
    expect(convertToBaseMinor(100, 0, 30, 0)).toBe(3000);
    // 10,000 MMK (0 decimals) @ 0.00022222 USD/MMK (if base is USD with 2 decimals) = $2.22 -> 222 cents
    expect(convertToBaseMinor(10000, 0, 0.00022222, 2)).toBe(222);
  });

  it('formats MMK and multi-currency strings properly including Burmese numerals', () => {
    expect(formatMoney(12500, 'MMK', DEFAULT_CURRENCIES)).toBe('12,500 Ks');
    expect(formatMoney(1250, 'USD', DEFAULT_CURRENCIES)).toBe('$12.50');
    expect(formatMoney(-5000, 'MMK', DEFAULT_CURRENCIES)).toBe('-5,000 Ks');
    expect(formatMoney(12500, 'MMK', DEFAULT_CURRENCIES, { showSign: true })).toBe('+12,500 Ks');
    expect(
      formatMoney(12500, 'MMK', DEFAULT_CURRENCIES, { burmeseNumerals: true })
    ).toBe('၁၂,၅၀၀ Ks');
  });

  it('converts numerals round-trip and formats editable input strings', () => {
    expect(toBurmeseNumerals('2026-12-05')).toBe('၂၀၂၆-၁၂-၀၅');
    expect(fromBurmeseNumerals('၂၀၂၆-၁၂-၀၅')).toBe('2026-12-05');
    expect(minorToInputString(1050, 2)).toBe('10.50');
    expect(minorToInputString(12500, 0)).toBe('12500');
  });

  it('computes percentage change and budget usage safely', () => {
    expect(percentChange(120, 100)).toBe(20);
    expect(percentChange(80, 100)).toBe(-20);
    expect(percentChange(100, 0)).toBeNull();
    expect(percentChange(0, 0)).toBe(0);
    expect(budgetUsagePercent(80000, 100000)).toBe(80);
    expect(budgetUsagePercent(105000, 100000)).toBe(105);
  });
});
