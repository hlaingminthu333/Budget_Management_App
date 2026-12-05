import { useMemo, useState } from 'react';
import { Filter, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useSettings } from '../context/SettingsContext';
import { useT } from '../i18n';
import {
  DEFAULT_TRANSACTION_FILTERS,
  filterAndSortTransactions,
  getCategoryDisplayName,
  groupTransactionsByDay,
  type TransactionFilterOptions,
  type TransactionSortBy,
} from '../utils/transactionFilters';
import { formatDisplayDate } from '../utils/date';
import { formatMoney, toBurmeseNumerals } from '../utils/money';
import { TransactionRow } from '../components/transactions/TransactionRow';

const PAGE_SIZE = 50;

export function TransactionsPage() {
  const { transactions, categories, categoriesMap, openQuickAdd, deleteTransaction } = useData();
  const { settings } = useSettings();
  const { t, lang } = useT();

  const [filters, setFilters] = useState<TransactionFilterOptions>(DEFAULT_TRANSACTION_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const burmeseDigits = lang === 'my' && settings.burmeseNumerals;

  const filtered = useMemo(
    () => filterAndSortTransactions(transactions, categoriesMap, filters),
    [transactions, categoriesMap, filters]
  );

  const paginated = useMemo(
    () => filtered.slice(0, visibleLimit),
    [filtered, visibleLimit]
  );

  const dayGroups = useMemo(() => groupTransactionsByDay(paginated), [paginated]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.type !== 'all') count += 1;
    if (filters.categoryId !== 'all') count += 1;
    if (filters.currency !== 'all') count += 1;
    if (filters.fromDate) count += 1;
    if (filters.toDate) count += 1;
    return count;
  }, [filters]);

  const hasAnyFilterOrSearch = activeFilterCount > 0 || Boolean(filters.search.trim());

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.transactions.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t.transactions.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openQuickAdd(null, 'expense')}
          className="hidden min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700 md:inline-flex"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t.nav.addTransaction}
        </button>
      </div>

      {/* Search + Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={filters.search}
              onChange={(e) => {
                setVisibleLimit(PAGE_SIZE);
                setFilters((prev) => ({ ...prev, search: e.target.value }));
              }}
              placeholder={t.transactions.searchPlaceholder}
              aria-label={t.common.search}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition ${
              showFilters || activeFilterCount > 0
                ? 'border-teal-600 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-500/15 dark:text-teal-300'
                : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>{t.transactions.filters}</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-teal-600 px-1.5 text-[11px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          <select
            aria-label={t.transactions.sortLabel}
            value={filters.sortBy}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, sortBy: e.target.value as TransactionSortBy }))
            }
            className="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="newest">{t.transactions.sortNewest}</option>
            <option value="oldest">{t.transactions.sortOldest}</option>
            <option value="highest">{t.transactions.sortHighest}</option>
            <option value="lowest">{t.transactions.sortLowest}</option>
          </select>
        </div>

        {/* Expanded Filter Controls */}
        {showFilters && (
          <div className="grid gap-3 border-t border-slate-100 pt-3 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.transactions.filterType}
              </label>
              <select
                value={filters.type}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    type: e.target.value as TransactionFilterOptions['type'],
                  }))
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">{t.common.all}</option>
                <option value="expense">{t.transactions.expense}</option>
                <option value="income">{t.transactions.income}</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.transactions.filterCategory}
              </label>
              <select
                value={filters.categoryId}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, categoryId: e.target.value }))
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">{t.common.all}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {getCategoryDisplayName(cat, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.transactions.filterCurrency}
              </label>
              <select
                value={filters.currency}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, currency: e.target.value }))
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">{t.common.all}</option>
                {settings.currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.transactions.fromDate}
              </label>
              <input
                type="date"
                value={filters.fromDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, fromDate: e.target.value }))}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.transactions.toDate}
              </label>
              <input
                type="date"
                value={filters.toDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, toDate: e.target.value }))}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            {hasAnyFilterOrSearch && (
              <div className="flex items-end sm:col-span-2 lg:col-span-5">
                <button
                  type="button"
                  onClick={() => setFilters(DEFAULT_TRANSACTION_FILTERS)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                >
                  <X className="h-3.5 w-3.5" />
                  {t.common.clear}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Empty States */}
      {transactions.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {t.transactions.emptyTitle}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {t.transactions.emptySubtitle}
          </p>
          <button
            type="button"
            onClick={() => openQuickAdd(null, 'expense')}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            {t.nav.addTransaction}
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Filter className="mx-auto mb-2 h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {t.transactions.noMatchesTitle}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            {t.transactions.noMatchesSubtitle}
          </p>
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_TRANSACTION_FILTERS)}
            className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {t.common.clear}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {dayGroups.map((group) => (
            <section key={group.date} className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {formatDisplayDate(group.date, lang, burmeseDigits)}
                </h2>
                <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
                  {group.incomeBase > 0 && (
                    <span className="text-emerald-600 dark:text-emerald-400">
                      +
                      {formatMoney(
                        group.incomeBase,
                        settings.baseCurrency,
                        settings.currencies,
                        { burmeseNumerals: burmeseDigits }
                      )}
                    </span>
                  )}
                  {group.expenseBase > 0 && (
                    <span className="text-rose-600 dark:text-rose-400">
                      -
                      {formatMoney(
                        group.expenseBase,
                        settings.baseCurrency,
                        settings.currencies,
                        { burmeseNumerals: burmeseDigits }
                      )}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                {group.items.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    category={categoriesMap.get(tx.categoryId)}
                    onEdit={(item) => openQuickAdd(item)}
                    onDelete={(item) => void deleteTransaction(item, t.transactions.deletedToast)}
                  />
                ))}
              </div>
            </section>
          ))}

          {/* Pagination */}
          {filtered.length > paginated.length && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.transactions.showingCount}{' '}
                {burmeseDigits ? toBurmeseNumerals(String(paginated.length)) : paginated.length}{' '}
                {t.transactions.ofCount}{' '}
                {burmeseDigits ? toBurmeseNumerals(String(filtered.length)) : filtered.length}
              </p>
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.common.loadMore}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
