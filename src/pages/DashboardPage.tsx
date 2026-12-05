import { Suspense, lazy, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useSettings } from '../context/SettingsContext';
import { useT } from '../i18n';
import type { PeriodType } from '../types/models';
import {
  computeExpenseCategoryBreakdown,
  computeIncomeExpenseTrend,
  computeMonthlyBudgetStatuses,
  computePeriodSummary,
} from '../utils/analytics';
import {
  formatPeriodLabel,
  getPeriodRange,
  shiftPeriodAnchor,
  todayLocalISO,
  toMonthKey,
} from '../utils/date';
import {
  formatMoney,
  getCurrencyConfig,
  toBurmeseNumerals,
} from '../utils/money';
import { CategoryIcon } from '../components/common/CategoryIcon';
import { BudgetAlertBanner } from '../components/budgets/BudgetAlertBanner';
import { BudgetProgressCard } from '../components/budgets/BudgetProgressCard';
import { TransactionRow } from '../components/transactions/TransactionRow';

const DashboardCharts = lazy(() => import('../components/dashboard/DashboardCharts'));

export function DashboardPage() {
  const {
    transactions,
    categoriesMap,
    budgets,
    goals,
    goalContributions,
    openQuickAdd,
    deleteTransaction,
  } = useData();
  const { settings } = useSettings();
  const { t, lang } = useT();

  const [period, setPeriod] = useState<PeriodType>('month');
  const [anchorDate, setAnchorDate] = useState(() => todayLocalISO());
  const today = todayLocalISO();
  const burmeseDigits = lang === 'my' && settings.burmeseNumerals;
  const baseCfg = getCurrencyConfig(settings.baseCurrency, settings.currencies);

  const range = useMemo(() => getPeriodRange(period, anchorDate), [period, anchorDate]);

  const summary = useMemo(
    () => computePeriodSummary(transactions, period, anchorDate),
    [transactions, period, anchorDate]
  );

  const breakdown = useMemo(
    () =>
      computeExpenseCategoryBreakdown(
        transactions,
        categoriesMap,
        range.start,
        range.end,
        lang,
        baseCfg
      ),
    [transactions, categoriesMap, range.start, range.end, lang, baseCfg]
  );

  const top5Expenses = useMemo(() => breakdown.slice(0, 5), [breakdown]);

  const trend = useMemo(
    () => computeIncomeExpenseTrend(transactions, period, anchorDate, lang, baseCfg),
    [transactions, period, anchorDate, lang, baseCfg]
  );

  const activeMonthKey = toMonthKey(anchorDate);
  const budgetStatuses = useMemo(
    () => computeMonthlyBudgetStatuses(budgets, transactions, categoriesMap, activeMonthKey),
    [budgets, transactions, categoriesMap, activeMonthKey]
  );

  const recentTransactions = useMemo(() => transactions.slice(0, 8), [transactions]);

  const goalTotalsMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of goalContributions) {
      map.set(c.goalId, (map.get(c.goalId) ?? 0) + c.amount);
    }
    return map;
  }, [goalContributions]);

  const renderDeltaBadge = (delta: number | null, invertGood = false) => {
    if (delta === null) {
      return (
        <span className="text-xs text-slate-400 dark:text-slate-500">
          {t.dashboard.noPrevData}
        </span>
      );
    }

    const isPositive = delta > 0;
    const isZero = delta === 0;
    const isGood = invertGood ? !isPositive : isPositive;

    const colorClass = isZero
      ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
      : isGood
      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
      : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300';

    const numText = `${isPositive ? '+' : ''}${delta}%`;
    const display = burmeseDigits ? toBurmeseNumerals(numText) : numText;

    return (
      <span
        className={`inline-flex items-center gap-0.5 rounded-lg px-2 py-0.5 text-xs font-semibold tabular-nums ${colorClass}`}
      >
        {!isZero &&
          (isPositive ? (
            <ArrowUpRight className="h-3.5 w-3.5" />
          ) : (
            <ArrowDownRight className="h-3.5 w-3.5" />
          ))}
        {display}
      </span>
    );
  };

  const isAnchorCurrent =
    period === 'day'
      ? anchorDate === today
      : period === 'month'
      ? toMonthKey(anchorDate) === toMonthKey(today)
      : anchorDate.slice(0, 4) === today.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Header + Period Switcher */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.dashboard.title}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {formatPeriodLabel(period, anchorDate, lang, burmeseDigits)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Today | This Month | This Year */}
          <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/75 p-1 dark:bg-slate-800">
            {(
              [
                { id: 'day', label: t.dashboard.periodDay },
                { id: 'month', label: t.dashboard.periodMonth },
                { id: 'year', label: t.dashboard.periodYear },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPeriod(item.id)}
                className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold transition sm:text-sm ${
                  period === item.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Prev / Next Arrows */}
          <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setAnchorDate((d) => shiftPeriodAnchor(period, d, -1))}
              aria-label="Previous period"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type={period === 'day' ? 'date' : period === 'month' ? 'month' : 'number'}
              aria-label="Select period"
              value={
                period === 'day'
                  ? anchorDate
                  : period === 'month'
                  ? toMonthKey(anchorDate)
                  : Number(anchorDate.slice(0, 4))
              }
              onChange={(e) => {
                const val = e.target.value;
                if (!val) return;
                if (period === 'day') setAnchorDate(val);
                else if (period === 'month') setAnchorDate(`${val}-01`);
                else if (/^\d{4}$/.test(val)) setAnchorDate(`${val}-01-01`);
              }}
              className="w-28 bg-transparent text-center text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-200"
            />
            <button
              type="button"
              onClick={() => setAnchorDate((d) => shiftPeriodAnchor(period, d, 1))}
              aria-label="Next period"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {!isAnchorCurrent && (
            <button
              type="button"
              onClick={() => setAnchorDate(today)}
              className="min-h-[38px] rounded-xl border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-teal-700 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300"
            >
              {t.dashboard.jumpCurrent}
            </button>
          )}
        </div>
      </div>

      {/* Empty onboarding banner when ledger is completely empty */}
      {transactions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-teal-300 bg-white p-8 text-center shadow-xs dark:border-teal-800 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400">
            <Wallet className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.dashboard.emptyDashboardTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {t.dashboard.emptyDashboardSubtitle}
          </p>
          <button
            type="button"
            onClick={() => openQuickAdd(null, 'expense')}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            {t.dashboard.addFirstEntry}
          </button>
        </div>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-3">
            {/* Total Income */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t.dashboard.totalIncome}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                {formatMoney(summary.incomeBase, settings.baseCurrency, settings.currencies, {
                  burmeseNumerals: burmeseDigits,
                })}
              </p>
              <div className="mt-2 flex items-center gap-2">
                {renderDeltaBadge(summary.incomeDeltaPct)}
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  {t.dashboard.vsPrevPeriod}
                </span>
              </div>
            </div>

            {/* Total Expense */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t.dashboard.totalExpense}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                  <TrendingDown className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
                {formatMoney(summary.expenseBase, settings.baseCurrency, settings.currencies, {
                  burmeseNumerals: burmeseDigits,
                })}
              </p>
              <div className="mt-2 flex items-center gap-2">
                {renderDeltaBadge(summary.expenseDeltaPct, true)}
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  {t.dashboard.vsPrevPeriod}
                </span>
              </div>
            </div>

            {/* Net Balance */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {t.dashboard.netBalance}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400">
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p
                className={`mt-2 text-2xl font-bold tabular-nums ${
                  summary.netBase >= 0
                    ? 'text-slate-900 dark:text-slate-100'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatMoney(summary.netBase, settings.baseCurrency, settings.currencies, {
                  burmeseNumerals: burmeseDigits,
                  showSign: summary.netBase > 0,
                })}
              </p>
              <div className="mt-2 flex items-center gap-2">
                {renderDeltaBadge(summary.netDeltaPct)}
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  {t.dashboard.vsPrevPeriod}
                </span>
              </div>
            </div>
          </div>

          {/* Budget Threshold Alert Banner */}
          <BudgetAlertBanner statuses={budgetStatuses} />

          {/* (a) Expense Donut + (b) Income vs Expense Trend (Lazy Recharts) */}
          <Suspense
            fallback={
              <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-900">
                {t.dashboard.chartLoading}
              </div>
            }
          >
            <DashboardCharts
              breakdown={breakdown}
              trend={trend}
              baseCurrency={settings.baseCurrency}
              currencies={settings.currencies}
              baseDecimals={baseCfg.decimals}
              burmeseDigits={burmeseDigits}
            />
          </Suspense>

          {/* (c) Top 5 Expense Categories + Budget Status + Goals Snapshot */}
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Top 5 Expense Categories */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {t.dashboard.topExpenseCategories}
              </h2>

              {top5Expenses.length === 0 ? (
                <p className="mt-4 text-sm text-slate-400 dark:text-slate-500">
                  {t.dashboard.noExpensesInPeriod}
                </p>
              ) : (
                <div className="mt-4 space-y-3.5">
                  {top5Expenses.map((item) => (
                    <div key={item.categoryId} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                            style={{ backgroundColor: item.color }}
                          >
                            <CategoryIcon name={item.icon} className="h-3.5 w-3.5" />
                          </span>
                          <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                            {item.name}
                          </span>
                        </div>
                        <span className="shrink-0 font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                          {formatMoney(
                            item.amountBase,
                            settings.baseCurrency,
                            settings.currencies,
                            { burmeseNumerals: burmeseDigits }
                          )}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(item.sharePct, 100)}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Budget Status Snapshot */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {t.dashboard.budgetStatusTitle}
                </h2>
                <Link
                  to="/budgets"
                  className="text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
                >
                  {budgetStatuses.length > 0 ? t.common.viewAll : t.dashboard.configureBudgets}
                </Link>
              </div>

              {budgetStatuses.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t.dashboard.noBudgetsSet}
                  </p>
                  <Link
                    to="/budgets"
                    className="mt-3 inline-flex min-h-[40px] items-center rounded-xl bg-teal-50 px-4 text-xs font-semibold text-teal-700 hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-300"
                  >
                    {t.dashboard.configureBudgets}
                  </Link>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {budgetStatuses.slice(0, 4).map((item) => (
                    <BudgetProgressCard key={item.budget.id} item={item} />
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {/* Savings Goals Snapshot + Recent Transactions */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Savings Goals Snapshot */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.dashboard.goalsSnapshotTitle}
            </h2>
            <Link
              to="/goals"
              className="text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
            >
              {t.dashboard.openGoals}
            </Link>
          </div>

          {goals.length === 0 ? (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-200 p-6 text-center dark:border-slate-800">
              <Target className="mb-2 h-6 w-6 text-slate-400" aria-hidden="true" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {t.dashboard.noGoalsYet}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {goals.slice(0, 3).map((goal) => {
                const saved = goalTotalsMap.get(goal.id) ?? 0;
                const pct =
                  goal.targetAmount > 0
                    ? Math.min(100, Math.round((saved / goal.targetAmount) * 100))
                    : 0;
                return (
                  <div
                    key={goal.id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        {goal.name}
                      </span>
                      <span className="text-xs font-bold text-teal-600 tabular-nums dark:text-teal-400">
                        {burmeseDigits ? `${toBurmeseNumerals(String(pct))}%` : `${pct}%`}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full bg-teal-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {formatMoney(saved, goal.currency, settings.currencies, {
                        burmeseNumerals: burmeseDigits,
                      })}{' '}
                      /{' '}
                      {formatMoney(goal.targetAmount, goal.currency, settings.currencies, {
                        burmeseNumerals: burmeseDigits,
                      })}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Transactions */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.dashboard.recentTransactionsTitle}
            </h2>
            {transactions.length > 0 && (
              <Link
                to="/transactions"
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 dark:text-teal-400"
              >
                {t.common.viewAll}
              </Link>
            )}
          </div>

          {recentTransactions.length === 0 ? (
            <p className="text-sm text-slate-400 dark:text-slate-500">
              {t.transactions.emptySubtitle}
            </p>
          ) : (
            <div className="space-y-2">
              {recentTransactions.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  category={categoriesMap.get(tx.categoryId)}
                  showDate
                  onEdit={(item) => openQuickAdd(item)}
                  onDelete={(item) => void deleteTransaction(item, t.transactions.deletedToast)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
