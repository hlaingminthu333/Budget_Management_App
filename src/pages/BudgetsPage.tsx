import React, { useEffect, useMemo, useState } from 'react';
import { Bell, BellOff, ChevronLeft, ChevronRight, Copy, Plus, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useSettings } from '../context/SettingsContext';
import { useT } from '../i18n';
import { LOCAL_USER_ID, type Category } from '../types/models';
import { computeMonthlyBudgetStatuses } from '../utils/analytics';
import { formatPeriodLabel, shiftPeriodAnchor, todayLocalISO, toMonthKey } from '../utils/date';
import { formatMoney, getCurrencyConfig, minorToInputString, parseMajorToMinor } from '../utils/money';
import { getCategoryDisplayName } from '../utils/transactionFilters';
import { notifyBudgetAlertsIfPermitted } from '../utils/budgetNotifications';
import { BudgetAlertBanner } from '../components/budgets/BudgetAlertBanner';
import { BudgetProgressCard } from '../components/budgets/BudgetProgressCard';
import { CategoryIcon } from '../components/common/CategoryIcon';

export function BudgetsPage() {
  const {
    transactions,
    categories,
    categoriesMap,
    budgets,
    upsertBudget,
    removeBudget,
    copyLastMonthBudgets,
  } = useData();
  const { settings } = useSettings();
  const { t, lang } = useT();

  const [anchorDate, setAnchorDate] = useState(() => todayLocalISO());
  const monthKey = toMonthKey(anchorDate);
  const currentMonthKey = toMonthKey(todayLocalISO());
  const prevMonthKey = toMonthKey(shiftPeriodAnchor('month', anchorDate, -1));
  const burmeseDigits = lang === 'my' && settings.burmeseNumerals;

  const [toast, setToast] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  );

  // Modal state for setting/editing a category limit
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [limitStr, setLimitStr] = useState('');
  const [limitError, setLimitError] = useState('');
  const [saving, setSaving] = useState(false);

  const statuses = useMemo(
    () => computeMonthlyBudgetStatuses(budgets, transactions, categoriesMap, monthKey),
    [budgets, transactions, categoriesMap, monthKey]
  );

  useEffect(() => {
    if (monthKey === currentMonthKey) {
      notifyBudgetAlertsIfPermitted(
        statuses,
        monthKey,
        lang,
        settings.baseCurrency,
        settings.currencies
      );
    }
  }, [statuses, monthKey, currentMonthKey, lang, settings.baseCurrency, settings.currencies]);

  const budgetedCatIds = useMemo(
    () => new Set(statuses.map((s) => s.budget.categoryId)),
    [statuses]
  );

  const unbudgetedExpenseCategories = useMemo(
    () =>
      categories.filter(
        (c) => c.type === 'expense' && !c.archived && !budgetedCatIds.has(c.id)
      ),
    [categories, budgetedCatIds]
  );

  const totals = useMemo(() => {
    let budgeted = 0;
    let spent = 0;
    for (const s of statuses) {
      budgeted += s.limitBase;
      spent += s.spentBase;
    }
    return { budgeted, spent, remaining: budgeted - spent };
  }, [statuses]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  };

  const handleCopyLastMonth = async () => {
    const count = await copyLastMonthBudgets(prevMonthKey, monthKey);
    if (count > 0) {
      showToast(`${t.budgets.copiedCountToast} ${count}`);
    } else {
      showToast(t.budgets.nothingToCopyToast);
    }
  };

  const handleRequestNotifications = async () => {
    if (typeof Notification === 'undefined') return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      notifyBudgetAlertsIfPermitted(
        statuses,
        monthKey,
        lang,
        settings.baseCurrency,
        settings.currencies
      );
    }
  };

  const openBudgetModal = (cat: Category, existingLimitMinor?: number) => {
    const baseCfg = getCurrencyConfig(settings.baseCurrency, settings.currencies);
    setEditingCat(cat);
    setLimitStr(
      existingLimitMinor !== undefined
        ? minorToInputString(existingLimitMinor, baseCfg.decimals)
        : ''
    );
    setLimitError('');
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCat) return;
    const baseCfg = getCurrencyConfig(settings.baseCurrency, settings.currencies);
    const limitMinor = parseMajorToMinor(limitStr, baseCfg.decimals);
    if (!Number.isFinite(limitMinor) || limitMinor <= 0) {
      setLimitError(t.budgets.limitError);
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      await upsertBudget({
        id: crypto.randomUUID(),
        userId: LOCAL_USER_ID,
        categoryId: editingCat.id,
        monthKey,
        monthlyLimitBase: limitMinor,
        createdAt: now,
        updatedAt: now,
      });
      setEditingCat(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.budgets.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.budgets.subtitle}</p>
        </div>

        {/* Month Switcher */}
        <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setAnchorDate((d) => shiftPeriodAnchor('month', d, -1))}
            aria-label="Previous month"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="min-w-[140px] px-2 text-center text-sm font-semibold text-slate-900 dark:text-slate-100">
            {formatPeriodLabel('month', anchorDate, lang, burmeseDigits)}
          </span>
          <button
            type="button"
            onClick={() => setAnchorDate((d) => shiftPeriodAnchor('month', d, 1))}
            aria-label="Next month"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleCopyLastMonth()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Copy className="h-4 w-4 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          {t.budgets.copyLastMonth}
        </button>

        {notifPermission !== 'unsupported' && (
          <button
            type="button"
            disabled={notifPermission === 'granted' || notifPermission === 'denied'}
            onClick={() => void handleRequestNotifications()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-70 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {notifPermission === 'granted' ? (
              <>
                <Bell className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t.budgets.notificationsEnabled}</span>
              </>
            ) : notifPermission === 'denied' ? (
              <>
                <BellOff className="h-4 w-4 text-slate-400" />
                <span>{t.budgets.notificationsBlocked}</span>
              </>
            ) : (
              <>
                <Bell className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>{t.budgets.notificationsEnable}</span>
              </>
            )}
          </button>
        )}
      </div>

      {toast && (
        <div
          role="status"
          className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
        >
          {toast}
        </div>
      )}

      {/* In-app Alert Banner */}
      <BudgetAlertBanner statuses={statuses} />

      {/* Summary Totals */}
      {statuses.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.budgets.totalBudgeted}
            </p>
            <p className="mt-1 text-xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
              {formatMoney(totals.budgeted, settings.baseCurrency, settings.currencies, {
                burmeseNumerals: burmeseDigits,
              })}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.budgets.totalSpent}
            </p>
            <p className="mt-1 text-xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
              {formatMoney(totals.spent, settings.baseCurrency, settings.currencies, {
                burmeseNumerals: burmeseDigits,
              })}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {totals.remaining < 0 ? t.budgets.overByLabel : t.budgets.totalRemaining}
            </p>
            <p
              className={`mt-1 text-xl font-bold tabular-nums ${
                totals.remaining < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatMoney(Math.abs(totals.remaining), settings.baseCurrency, settings.currencies, {
                burmeseNumerals: burmeseDigits,
              })}
            </p>
          </div>
        </div>
      )}

      {/* Active Budgets */}
      {statuses.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.budgets.emptyTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {t.budgets.emptySubtitle}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {statuses.map((item) => (
            <BudgetProgressCard
              key={item.budget.id}
              item={item}
              onEdit={() => {
                if (item.category) openBudgetModal(item.category, item.limitBase);
              }}
              onRemove={() => void removeBudget(item.budget.id)}
            />
          ))}
        </div>
      )}

      {/* Unbudgeted Expense Categories */}
      {unbudgetedExpenseCategories.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t.budgets.unbudgetedCategories}
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {unbudgetedExpenseCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: cat.color }}
                  >
                    <CategoryIcon name={cat.icon} className="h-4 w-4" />
                  </div>
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                    {getCategoryDisplayName(cat, lang)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openBudgetModal(cat)}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-teal-50 px-3 text-xs font-semibold text-teal-700 hover:bg-teal-100 dark:bg-teal-500/15 dark:text-teal-300 dark:hover:bg-teal-500/25"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t.budgets.setBudget}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Set / Edit Budget Modal */}
      {editingCat && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="budget-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingCat(null);
          }}
        >
          <div className="w-full max-w-md rounded-t-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: editingCat.color }}
                >
                  <CategoryIcon name={editingCat.icon} className="h-4 w-4" />
                </div>
                <h2
                  id="budget-modal-title"
                  className="text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  {getCategoryDisplayName(editingCat, lang)}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setEditingCat(null)}
                aria-label={t.common.close}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="budget-limit-input"
                  className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400"
                >
                  {t.budgets.monthlyLimitInput} ({settings.baseCurrency})
                </label>
                <input
                  id="budget-limit-input"
                  type="text"
                  inputMode="decimal"
                  autoFocus
                  value={limitStr}
                  onChange={(e) => {
                    setLimitError('');
                    setLimitStr(e.target.value);
                  }}
                  placeholder="300000"
                  className="min-h-[52px] w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-xl font-bold text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                {limitError && (
                  <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {limitError}
                  </p>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] flex-1 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
