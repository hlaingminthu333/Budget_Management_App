import { eachDayOfInterval, format, parseISO, subDays } from 'date-fns';
import type { Budget, Category, CurrencyConfig, Language, PeriodType, Transaction } from '../types/models';
import { budgetUsagePercent, minorToMajorNumber, percentChange } from './money';
import { daysInMonthNumber, getPeriodRange, toMonthKey } from './date';
import { getCategoryDisplayName } from './transactionFilters';

export interface PeriodSummary {
  incomeBase: number;
  expenseBase: number;
  netBase: number;
  prevIncomeBase: number;
  prevExpenseBase: number;
  prevNetBase: number;
  incomeDeltaPct: number | null;
  expenseDeltaPct: number | null;
  netDeltaPct: number | null;
}

export function computePeriodSummary(
  transactions: Transaction[],
  period: PeriodType,
  anchorDateISO: string
): PeriodSummary {
  const range = getPeriodRange(period, anchorDateISO);
  let incomeBase = 0;
  let expenseBase = 0;
  let prevIncomeBase = 0;
  let prevExpenseBase = 0;

  for (const tx of transactions) {
    if (tx.date >= range.start && tx.date <= range.end) {
      if (tx.type === 'income') incomeBase += tx.baseAmount;
      else expenseBase += tx.baseAmount;
    } else if (tx.date >= range.prevStart && tx.date <= range.prevEnd) {
      if (tx.type === 'income') prevIncomeBase += tx.baseAmount;
      else prevExpenseBase += tx.baseAmount;
    }
  }

  const netBase = incomeBase - expenseBase;
  const prevNetBase = prevIncomeBase - prevExpenseBase;

  return {
    incomeBase,
    expenseBase,
    netBase,
    prevIncomeBase,
    prevExpenseBase,
    prevNetBase,
    incomeDeltaPct: percentChange(incomeBase, prevIncomeBase),
    expenseDeltaPct: percentChange(expenseBase, prevExpenseBase),
    netDeltaPct: percentChange(netBase, prevNetBase),
  };
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  amountBase: number;
  amountMajor: number;
  sharePct: number;
}

export function computeExpenseCategoryBreakdown(
  transactions: Transaction[],
  categoriesMap: Map<string, Category>,
  startISO: string,
  endISO: string,
  lang: Language,
  baseCurrencyConfig: CurrencyConfig
): CategoryBreakdownItem[] {
  const totals = new Map<string, number>();
  let totalExpense = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (tx.date < startISO || tx.date > endISO) continue;
    totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + tx.baseAmount);
    totalExpense += tx.baseAmount;
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [categoryId, amountBase] of totals.entries()) {
    const cat = categoriesMap.get(categoryId);
    items.push({
      categoryId,
      name: getCategoryDisplayName(cat, lang),
      icon: cat?.icon ?? 'tag',
      color: cat?.color ?? '#64748b',
      amountBase,
      amountMajor: minorToMajorNumber(amountBase, baseCurrencyConfig.decimals),
      sharePct: totalExpense > 0 ? Math.round((amountBase / totalExpense) * 1000) / 10 : 0,
    });
  }

  return items.sort((a, b) => b.amountBase - a.amountBase);
}

export interface TrendPoint {
  label: string;
  income: number;
  expense: number;
}

const SHORT_MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SHORT_MONTHS_MY = ['ဇန်', 'ဖေ', 'မတ်', 'ဧပြီ', 'မေ', 'ဇွန်', 'ဇူ', 'ဩ', 'စက်', 'အောက်', 'နို', 'ဒီ'];

export function computeIncomeExpenseTrend(
  transactions: Transaction[],
  period: PeriodType,
  anchorDateISO: string,
  lang: Language,
  baseCurrencyConfig: CurrencyConfig
): TrendPoint[] {
  const decimals = baseCurrencyConfig.decimals;

  if (period === 'day') {
    // Show 7-day rolling window ending on anchorDateISO so daily view still offers clear context
    const endDate = parseISO(anchorDateISO);
    const startDate = subDays(endDate, 6);
    const days = eachDayOfInterval({ start: startDate, end: endDate });
    const buckets = new Map<string, { income: number; expense: number }>();

    for (const d of days) {
      buckets.set(format(d, 'yyyy-MM-dd'), { income: 0, expense: 0 });
    }

    for (const tx of transactions) {
      const bucket = buckets.get(tx.date);
      if (!bucket) continue;
      if (tx.type === 'income') bucket.income += tx.baseAmount;
      else bucket.expense += tx.baseAmount;
    }

    return days.map((d) => {
      const key = format(d, 'yyyy-MM-dd');
      const b = buckets.get(key) ?? { income: 0, expense: 0 };
      return {
        label: format(d, 'MM/dd'),
        income: minorToMajorNumber(b.income, decimals),
        expense: minorToMajorNumber(b.expense, decimals),
      };
    });
  }

  if (period === 'month') {
    const monthKey = toMonthKey(anchorDateISO);
    const [yearStr = '2026', monthStr = '01'] = monthKey.split('-');
    const year = Number(yearStr);
    const monthNum = Number(monthStr);
    const totalDays = daysInMonthNumber(year, monthNum);

    const incomeByDay = new Array<number>(totalDays).fill(0);
    const expenseByDay = new Array<number>(totalDays).fill(0);

    for (const tx of transactions) {
      if (!tx.date.startsWith(monthKey)) continue;
      const dayNum = Number(tx.date.slice(8, 10));
      if (dayNum < 1 || dayNum > totalDays) continue;
      if (tx.type === 'income') {
        incomeByDay[dayNum - 1] = (incomeByDay[dayNum - 1] ?? 0) + tx.baseAmount;
      } else {
        expenseByDay[dayNum - 1] = (expenseByDay[dayNum - 1] ?? 0) + tx.baseAmount;
      }
    }

    return incomeByDay.map((inc, idx) => ({
      label: String(idx + 1),
      income: minorToMajorNumber(inc, decimals),
      expense: minorToMajorNumber(expenseByDay[idx] ?? 0, decimals),
    }));
  }

  // Year: 12 monthly buckets
  const yearPrefix = anchorDateISO.slice(0, 4);
  const incomeByMonth = new Array<number>(12).fill(0);
  const expenseByMonth = new Array<number>(12).fill(0);

  for (const tx of transactions) {
    if (!tx.date.startsWith(yearPrefix)) continue;
    const monthIdx = Number(tx.date.slice(5, 7)) - 1;
    if (monthIdx < 0 || monthIdx > 11) continue;
    if (tx.type === 'income') {
      incomeByMonth[monthIdx] = (incomeByMonth[monthIdx] ?? 0) + tx.baseAmount;
    } else {
      expenseByMonth[monthIdx] = (expenseByMonth[monthIdx] ?? 0) + tx.baseAmount;
    }
  }

  const labels = lang === 'my' ? SHORT_MONTHS_MY : SHORT_MONTHS_EN;
  return labels.map((label, idx) => ({
    label,
    income: minorToMajorNumber(incomeByMonth[idx] ?? 0, decimals),
    expense: minorToMajorNumber(expenseByMonth[idx] ?? 0, decimals),
  }));
}

export type BudgetHealth = 'normal' | 'warning' | 'over';

export interface BudgetProgressItem {
  budget: Budget;
  category?: Category;
  spentBase: number;
  limitBase: number;
  remainingBase: number;
  percentUsed: number;
  health: BudgetHealth;
}

export function computeMonthlyBudgetStatuses(
  budgets: Budget[],
  transactions: Transaction[],
  categoriesMap: Map<string, Category>,
  monthKey: string
): BudgetProgressItem[] {
  const monthBudgets = budgets.filter((b) => b.monthKey === monthKey);
  if (monthBudgets.length === 0) return [];

  const spentByCategory = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (!tx.date.startsWith(monthKey)) continue;
    spentByCategory.set(
      tx.categoryId,
      (spentByCategory.get(tx.categoryId) ?? 0) + tx.baseAmount
    );
  }

  return monthBudgets
    .map((budget) => {
      const spentBase = spentByCategory.get(budget.categoryId) ?? 0;
      const limitBase = budget.monthlyLimitBase;
      const remainingBase = limitBase - spentBase;
      const percentUsed = budgetUsagePercent(spentBase, limitBase);
      const health: BudgetHealth =
        percentUsed >= 100 ? 'over' : percentUsed >= 80 ? 'warning' : 'normal';

      return {
        budget,
        category: categoriesMap.get(budget.categoryId),
        spentBase,
        limitBase,
        remainingBase,
        percentUsed,
        health,
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed);
}
