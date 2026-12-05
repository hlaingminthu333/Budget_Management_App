import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Check, RotateCcw, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useSettings } from '../../context/SettingsContext';
import { useT } from '../../i18n';
import { LOCAL_USER_ID, type Transaction, type TransactionType } from '../../types/models';
import {
  convertToBaseMinor,
  formatMoney,
  getCurrencyConfig,
  minorToInputString,
  parseMajorToMinor,
} from '../../utils/money';
import { shiftPeriodAnchor, todayLocalISO } from '../../utils/date';
import { exchangeRateService } from '../../services/exchangeRateService';
import { CategoryIcon } from '../common/CategoryIcon';
import { getCategoryDisplayName } from '../../utils/transactionFilters';

const DRAFT_STORAGE_KEY = 'kyatkeeper-tx-draft-v1';

interface DraftFormState {
  type: TransactionType;
  amountStr: string;
  currency: string;
  exchangeRateStr: string;
  categoryId: string;
  date: string;
  note: string;
  tagsStr: string;
}

function loadDraft(): DraftFormState | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DraftFormState>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (
      !parsed.amountStr &&
      !parsed.note &&
      !parsed.tagsStr &&
      !parsed.categoryId
    ) {
      return null;
    }
    return {
      type: parsed.type === 'income' ? 'income' : 'expense',
      amountStr: typeof parsed.amountStr === 'string' ? parsed.amountStr : '',
      currency: typeof parsed.currency === 'string' ? parsed.currency : 'MMK',
      exchangeRateStr: typeof parsed.exchangeRateStr === 'string' ? parsed.exchangeRateStr : '1',
      categoryId: typeof parsed.categoryId === 'string' ? parsed.categoryId : '',
      date: typeof parsed.date === 'string' ? parsed.date : todayLocalISO(),
      note: typeof parsed.note === 'string' ? parsed.note : '',
      tagsStr: typeof parsed.tagsStr === 'string' ? parsed.tagsStr : '',
    };
  } catch {
    return null;
  }
}

function clearDraft(): void {
  try {
    sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function QuickAddTransactionSheet() {
  const {
    quickAddOpen,
    editingTransaction,
    quickAddInitialType,
    categories,
    closeQuickAdd,
    saveTransaction,
  } = useData();
  const { settings } = useSettings();
  const { t, lang } = useT();

  const [type, setType] = useState<TransactionType>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [currency, setCurrency] = useState(settings.baseCurrency);
  const [exchangeRateStr, setExchangeRateStr] = useState('1');
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(() => todayLocalISO());
  const [note, setNote] = useState('');
  const [tagsStr, setTagsStr] = useState('');
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const isForeignCurrency = currency.toUpperCase() !== settings.baseCurrency.toUpperCase();
  const burmeseDigits = lang === 'my' && settings.burmeseNumerals;

  // Initialize form whenever sheet opens
  useEffect(() => {
    if (!quickAddOpen) return;
    setErrors({});

    if (editingTransaction) {
      const cfg = getCurrencyConfig(editingTransaction.currency, settings.currencies);
      setType(editingTransaction.type);
      setAmountStr(minorToInputString(editingTransaction.originalAmount, cfg.decimals));
      setCurrency(editingTransaction.currency);
      setExchangeRateStr(String(editingTransaction.exchangeRate));
      setCategoryId(editingTransaction.categoryId);
      setDate(editingTransaction.date);
      setNote(editingTransaction.note);
      setTagsStr(editingTransaction.tags.join(', '));
      setRestoredDraft(false);
      return;
    }

    const draft = loadDraft();
    if (draft) {
      setType(draft.type);
      setAmountStr(draft.amountStr);
      setCurrency(draft.currency || settings.baseCurrency);
      setExchangeRateStr(draft.exchangeRateStr || '1');
      setCategoryId(draft.categoryId);
      setDate(draft.date || todayLocalISO());
      setNote(draft.note);
      setTagsStr(draft.tagsStr);
      setRestoredDraft(true);
    } else {
      setType(quickAddInitialType);
      setAmountStr('');
      setCurrency(settings.baseCurrency);
      setExchangeRateStr('1');
      setCategoryId('');
      setDate(todayLocalISO());
      setNote('');
      setTagsStr('');
      setRestoredDraft(false);
    }
  }, [quickAddOpen, editingTransaction, quickAddInitialType, settings.baseCurrency, settings.currencies]);

  // Persist draft on edits when adding a new entry
  useEffect(() => {
    if (!quickAddOpen || editingTransaction) return;
    const hasContent = Boolean(amountStr || note || tagsStr || categoryId);
    if (!hasContent) {
      clearDraft();
      return;
    }
    try {
      const draft: DraftFormState = {
        type,
        amountStr,
        currency,
        exchangeRateStr,
        categoryId,
        date,
        note,
        tagsStr,
      };
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore
    }
  }, [quickAddOpen, editingTransaction, type, amountStr, currency, exchangeRateStr, categoryId, date, note, tagsStr]);

  // Active categories for the chosen type (plus currently selected archived category when editing)
  const availableCategories = useMemo(() => {
    return categories.filter(
      (c) => c.type === type && (!c.archived || c.id === categoryId)
    );
  }, [categories, type, categoryId]);

  // Ensure a default category is highlighted when switching type if none selected
  useEffect(() => {
    if (!quickAddOpen) return;
    const stillValid = availableCategories.some((c) => c.id === categoryId);
    if (!stillValid && availableCategories[0]) {
      setCategoryId(availableCategories[0].id);
    }
  }, [quickAddOpen, availableCategories, categoryId]);

  const handleCurrencyChange = async (nextCurrency: string) => {
    setCurrency(nextCurrency);
    if (nextCurrency.toUpperCase() === settings.baseCurrency.toUpperCase()) {
      setExchangeRateStr('1');
      return;
    }
    const suggested = await exchangeRateService.resolveSuggestedRate(nextCurrency, settings);
    setExchangeRateStr(String(suggested));
  };

  const handleDiscardDraft = () => {
    clearDraft();
    setType(quickAddInitialType);
    setAmountStr('');
    setCurrency(settings.baseCurrency);
    setExchangeRateStr('1');
    setCategoryId(availableCategories[0]?.id ?? '');
    setDate(todayLocalISO());
    setNote('');
    setTagsStr('');
    setRestoredDraft(false);
    setErrors({});
  };

  // Live converted base amount preview
  const previewBaseMinor = useMemo(() => {
    const fromCfg = getCurrencyConfig(currency, settings.currencies);
    const baseCfg = getCurrencyConfig(settings.baseCurrency, settings.currencies);
    const origMinor = parseMajorToMinor(amountStr, fromCfg.decimals);
    const rate = Number(exchangeRateStr);
    if (!Number.isFinite(origMinor) || origMinor <= 0 || !Number.isFinite(rate) || rate <= 0) {
      return null;
    }
    const effectiveRate = isForeignCurrency ? rate : 1;
    return convertToBaseMinor(origMinor, fromCfg.decimals, effectiveRate, baseCfg.decimals);
  }, [amountStr, currency, exchangeRateStr, isForeignCurrency, settings.baseCurrency, settings.currencies]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    const fromCfg = getCurrencyConfig(currency, settings.currencies);
    const baseCfg = getCurrencyConfig(settings.baseCurrency, settings.currencies);
    const origMinor = parseMajorToMinor(amountStr, fromCfg.decimals);

    if (!Number.isFinite(origMinor) || origMinor <= 0) {
      nextErrors.amount = t.transactions.amountError;
    }

    const parsedRate = isForeignCurrency ? Number(exchangeRateStr) : 1;
    if (isForeignCurrency && (!Number.isFinite(parsedRate) || parsedRate <= 0)) {
      nextErrors.rate = t.transactions.rateError;
    }

    if (!categoryId) {
      nextErrors.category = t.transactions.categoryError;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      nextErrors.date = t.transactions.dateError;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const baseAmount = convertToBaseMinor(
        origMinor,
        fromCfg.decimals,
        parsedRate,
        baseCfg.decimals
      );
      const tags = tagsStr
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const record: Transaction = {
        id: editingTransaction?.id ?? crypto.randomUUID(),
        userId: editingTransaction?.userId ?? LOCAL_USER_ID,
        type,
        originalAmount: origMinor,
        currency,
        exchangeRate: parsedRate,
        baseAmount,
        categoryId,
        date,
        note: note.trim(),
        tags,
        recurringRuleId: editingTransaction?.recurringRuleId,
        createdAt: editingTransaction?.createdAt ?? now,
        updatedAt: now,
      };

      await saveTransaction(record);
      clearDraft();
      closeQuickAdd();
    } finally {
      setSaving(false);
    }
  };

  if (!quickAddOpen) return null;

  const today = todayLocalISO();
  const yesterday = shiftPeriodAnchor('day', today, -1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeQuickAdd();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl sm:p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2
            id="quick-add-title"
            className="text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            {editingTransaction ? t.transactions.editTitle : t.transactions.newTitle}
          </h2>
          <button
            type="button"
            onClick={closeQuickAdd}
            aria-label={t.common.close}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Restored draft banner */}
        {restoredDraft && !editingTransaction && (
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <span>{t.transactions.draftRestored}</span>
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="inline-flex items-center gap-1 font-semibold underline hover:no-underline"
            >
              <RotateCcw className="h-3 w-3" />
              {t.transactions.discardDraft}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Expense / Income Segmented Toggle */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition ${
                type === 'expense'
                  ? 'bg-white text-rose-600 shadow-xs dark:bg-slate-900 dark:text-rose-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {t.transactions.expense}
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition ${
                type === 'income'
                  ? 'bg-white text-emerald-600 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {t.transactions.income}
            </button>
          </div>

          {/* Large Amount + Currency Row */}
          <div>
            <label
              htmlFor="tx-amount"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              {t.transactions.amountLabel}
            </label>
            <div className="flex gap-2">
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                autoFocus
                value={amountStr}
                onChange={(e) => {
                  setErrors((prev) => ({ ...prev, amount: '' }));
                  setAmountStr(e.target.value);
                }}
                placeholder={t.transactions.amountPlaceholder}
                className={`min-h-[56px] min-w-0 flex-1 rounded-2xl border bg-slate-50 px-4 text-2xl font-bold tracking-tight text-slate-900 focus:outline-none focus:ring-2 dark:bg-slate-800 dark:text-slate-100 ${
                  errors.amount
                    ? 'border-rose-500 focus:ring-rose-500/20'
                    : 'border-slate-200 focus:border-teal-600 focus:ring-teal-500/20 dark:border-slate-700'
                }`}
              />

              <label htmlFor="tx-currency" className="sr-only">
                {t.transactions.currencyLabel}
              </label>
              <select
                id="tx-currency"
                value={currency}
                onChange={(e) => void handleCurrencyChange(e.target.value)}
                className="min-h-[56px] rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-800 focus:border-teal-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {settings.currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>
            {errors.amount && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.amount}
              </p>
            )}
          </div>

          {/* Multi-currency Exchange Rate & Base Preview */}
          {isForeignCurrency && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="tx-rate"
                  className="text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  {t.transactions.exchangeRateLabel} (1 {currency} = ? {settings.baseCurrency})
                </label>
                <input
                  id="tx-rate"
                  type="number"
                  step="any"
                  min="0"
                  inputMode="decimal"
                  value={exchangeRateStr}
                  onChange={(e) => {
                    setErrors((prev) => ({ ...prev, rate: '' }));
                    setExchangeRateStr(e.target.value);
                  }}
                  className="min-h-[40px] w-36 rounded-xl border border-slate-200 bg-white px-3 text-right text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              {errors.rate && (
                <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errors.rate}
                </p>
              )}
              {previewBaseMinor !== null && (
                <p className="mt-2 text-right text-xs font-medium text-teal-700 dark:text-teal-300">
                  {t.transactions.convertedPreview}:{' '}
                  <span className="font-bold">
                    {formatMoney(previewBaseMinor, settings.baseCurrency, settings.currencies, {
                      burmeseNumerals: burmeseDigits,
                    })}
                  </span>
                </p>
              )}
            </div>
          )}

          {/* Category Chips */}
          <div>
            <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t.transactions.categoryLabel}
            </span>
            <div className="flex flex-wrap gap-2">
              {availableCategories.map((cat) => {
                const selected = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setErrors((prev) => ({ ...prev, category: '' }));
                      setCategoryId(cat.id);
                    }}
                    className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? 'border-teal-600 bg-teal-50 text-teal-800 ring-1 ring-teal-600 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-200'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
                    </span>
                    <span>{getCategoryDisplayName(cat, lang)}</span>
                  </button>
                );
              })}
            </div>
            {errors.category && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.category}
              </p>
            )}
          </div>

          {/* Date Picker + Quick Today/Yesterday */}
          <div>
            <label
              htmlFor="tx-date"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              {t.transactions.dateLabel}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[160px] flex-1">
                <Calendar
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="tx-date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setErrors((prev) => ({ ...prev, date: '' }));
                    setDate(e.target.value);
                  }}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
              <button
                type="button"
                onClick={() => setDate(today)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-medium ${
                  date === today
                    ? 'border-teal-600 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-500/15 dark:text-teal-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {t.common.today}
              </button>
              <button
                type="button"
                onClick={() => setDate(yesterday)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-medium ${
                  date === yesterday
                    ? 'border-teal-600 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-500/15 dark:text-teal-300'
                    : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {t.common.yesterday}
              </button>
            </div>
            {errors.date && (
              <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                {errors.date}
              </p>
            )}
          </div>

          {/* Optional Note & Tags */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-note"
                className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                {t.transactions.noteLabel}
              </label>
              <input
                id="tx-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.transactions.notePlaceholder}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="tx-tags"
                className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                {t.transactions.tagsLabel}
              </label>
              <input
                id="tx-tags"
                type="text"
                value={tagsStr}
                onChange={(e) => setTagsStr(e.target.value)}
                placeholder={t.transactions.tagsPlaceholder}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Save Footer */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={closeQuickAdd}
              className="min-h-[48px] flex-1 rounded-2xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[48px] flex-[2] items-center justify-center gap-2 rounded-2xl bg-teal-600 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-50"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              {t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
