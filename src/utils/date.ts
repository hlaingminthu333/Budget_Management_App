import {
  addDays,
  addMonths,
  addYears,
  endOfMonth,
  endOfYear,
  format,
  getDaysInMonth,
  parseISO,
  startOfMonth,
  startOfYear,
  subDays,
  subMonths,
  subYears,
} from 'date-fns';
import type { Language, PeriodType } from '../types/models';
import { toBurmeseNumerals } from './money';

/**
 * Returns today's date in local time as YYYY-MM-DD.
 */
export function todayLocalISO(referenceDate: Date = new Date()): string {
  return format(referenceDate, 'yyyy-MM-dd');
}

/**
 * Extracts YYYY-MM from a YYYY-MM-DD date string.
 */
export function toMonthKey(dateISO: string): string {
  return dateISO.slice(0, 7);
}

/**
 * Extracts YYYY from a YYYY-MM-DD date string.
 */
export function toYearKey(dateISO: string): string {
  return dateISO.slice(0, 4);
}

export interface PeriodRange {
  start: string;
  end: string;
  prevStart: string;
  prevEnd: string;
}

/**
 * Computes inclusive YYYY-MM-DD start/end bounds for the selected period and its immediate previous period.
 */
export function getPeriodRange(period: PeriodType, anchorDateISO: string): PeriodRange {
  const anchor = parseISO(anchorDateISO);

  if (period === 'day') {
    const prev = subDays(anchor, 1);
    const dayStr = format(anchor, 'yyyy-MM-dd');
    const prevStr = format(prev, 'yyyy-MM-dd');
    return { start: dayStr, end: dayStr, prevStart: prevStr, prevEnd: prevStr };
  }

  if (period === 'month') {
    const start = startOfMonth(anchor);
    const end = endOfMonth(anchor);
    const prevAnchor = subMonths(start, 1);
    const prevStart = startOfMonth(prevAnchor);
    const prevEnd = endOfMonth(prevAnchor);
    return {
      start: format(start, 'yyyy-MM-dd'),
      end: format(end, 'yyyy-MM-dd'),
      prevStart: format(prevStart, 'yyyy-MM-dd'),
      prevEnd: format(prevEnd, 'yyyy-MM-dd'),
    };
  }

  const start = startOfYear(anchor);
  const end = endOfYear(anchor);
  const prevAnchor = subYears(start, 1);
  const prevStart = startOfYear(prevAnchor);
  const prevEnd = endOfYear(prevAnchor);
  return {
    start: format(start, 'yyyy-MM-dd'),
    end: format(end, 'yyyy-MM-dd'),
    prevStart: format(prevStart, 'yyyy-MM-dd'),
    prevEnd: format(prevEnd, 'yyyy-MM-dd'),
  };
}

/**
 * Shifts a period anchor date forward or backward by `delta` periods.
 */
export function shiftPeriodAnchor(
  period: PeriodType,
  anchorDateISO: string,
  delta: number
): string {
  const anchor = parseISO(anchorDateISO);
  if (period === 'day') return format(addDays(anchor, delta), 'yyyy-MM-dd');
  if (period === 'month') return format(addMonths(anchor, delta), 'yyyy-MM-dd');
  return format(addYears(anchor, delta), 'yyyy-MM-dd');
}

/**
 * Returns the number of calendar days in a given 1-based month (1..12).
 */
export function daysInMonthNumber(year: number, month1Based: number): number {
  return getDaysInMonth(new Date(year, month1Based - 1, 1));
}

const MYANMAR_MONTHS = [
  'ဇန်နဝါရီ',
  'ဖေဖော်ဝါရီ',
  'မတ်',
  'ဧပြီ',
  'မေ',
  'ဇွန်',
  'ဇူလိုင်',
  'ဩဂုတ်',
  'စက်တင်ဘာ',
  'အောက်တိုဘာ',
  'နိုဝင်ဘာ',
  'ဒီဇင်ဘာ',
] as const;

/**
 * Formats a YYYY-MM-DD date for display in English or Myanmar Unicode.
 */
export function formatDisplayDate(
  dateISO: string,
  lang: Language,
  burmeseNumerals = false
): string {
  const d = parseISO(dateISO);
  if (Number.isNaN(d.getTime())) return dateISO;

  if (lang === 'my') {
    const monthName = MYANMAR_MONTHS[d.getMonth()] ?? '';
    const raw = `${d.getDate()} ${monthName} ${d.getFullYear()}`;
    return burmeseNumerals ? toBurmeseNumerals(raw) : raw;
  }

  return format(d, 'MMM d, yyyy');
}

/**
 * Formats a period label (e.g. "December 2026" or "2026").
 */
export function formatPeriodLabel(
  period: PeriodType,
  anchorDateISO: string,
  lang: Language,
  burmeseNumerals = false
): string {
  const d = parseISO(anchorDateISO);
  if (Number.isNaN(d.getTime())) return anchorDateISO;

  if (period === 'day') {
    return formatDisplayDate(anchorDateISO, lang, burmeseNumerals);
  }

  if (period === 'month') {
    if (lang === 'my') {
      const monthName = MYANMAR_MONTHS[d.getMonth()] ?? '';
      const raw = `${monthName} ${d.getFullYear()}`;
      return burmeseNumerals ? toBurmeseNumerals(raw) : raw;
    }
    return format(d, 'MMMM yyyy');
  }

  const yearStr = String(d.getFullYear());
  return lang === 'my' && burmeseNumerals ? toBurmeseNumerals(yearStr) : yearStr;
}
