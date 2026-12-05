import { describe, expect, it } from 'vitest';
import {
  daysInMonthNumber,
  formatDisplayDate,
  getPeriodRange,
  shiftPeriodAnchor,
  toMonthKey,
} from './date';

describe('date utilities', () => {
  it('computes day, month, and year ranges with previous periods', () => {
    expect(getPeriodRange('day', '2026-03-01')).toEqual({
      start: '2026-03-01',
      end: '2026-03-01',
      prevStart: '2026-02-28',
      prevEnd: '2026-02-28',
    });

    expect(getPeriodRange('month', '2024-02-15')).toEqual({
      start: '2024-02-01',
      end: '2024-02-29',
      prevStart: '2024-01-01',
      prevEnd: '2024-01-31',
    });

    expect(getPeriodRange('year', '2026-06-10')).toEqual({
      start: '2026-01-01',
      end: '2026-12-31',
      prevStart: '2025-01-01',
      prevEnd: '2025-12-31',
    });
  });

  it('shifts period anchors accurately', () => {
    expect(shiftPeriodAnchor('day', '2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftPeriodAnchor('month', '2026-01-31', 1)).toBe('2026-02-28');
    expect(shiftPeriodAnchor('year', '2026-05-10', -1)).toBe('2025-05-10');
  });

  it('handles month keys, leap-year day counts, and Burmese display dates', () => {
    expect(toMonthKey('2026-12-05')).toBe('2026-12');
    expect(daysInMonthNumber(2024, 2)).toBe(29);
    expect(daysInMonthNumber(2025, 2)).toBe(28);
    expect(formatDisplayDate('2026-12-05', 'en')).toBe('Dec 5, 2026');
    expect(formatDisplayDate('2026-12-05', 'my', true)).toBe('၅ ဒီဇင်ဘာ ၂၀၂၆');
  });
});
