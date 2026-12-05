import React, { useRef, useState } from 'react';
import { Pencil, Repeat, Trash2 } from 'lucide-react';
import type { Category, Transaction } from '../../types/models';
import { useSettings } from '../../context/SettingsContext';
import { useT } from '../../i18n';
import { formatMoney } from '../../utils/money';
import { formatDisplayDate } from '../../utils/date';
import { CategoryIcon } from '../common/CategoryIcon';
import { getCategoryDisplayName } from '../../utils/transactionFilters';

interface TransactionRowProps {
  transaction: Transaction;
  category?: Category;
  showDate?: boolean;
  onEdit?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => void;
}

export function TransactionRow({
  transaction,
  category,
  showDate = false,
  onEdit,
  onDelete,
}: TransactionRowProps) {
  const { settings } = useSettings();
  const { t, lang } = useT();
  const burmeseDigits = lang === 'my' && settings.burmeseNumerals;

  const isForeign = transaction.currency.toUpperCase() !== settings.baseCurrency.toUpperCase();
  const isIncome = transaction.type === 'income';

  // Touch swipe-left reveal for mobile quick Edit/Delete
  const [swipedOpen, setSwipedOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    if (delta < -48) {
      setSwipedOpen(true);
    } else if (delta > 36) {
      setSwipedOpen(false);
    }
    touchStartX.current = null;
  };

  return (
    <div
      className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className={`flex items-center gap-3 px-3.5 py-3 transition-transform duration-200 ${
          swipedOpen ? '-translate-x-28 sm:translate-x-0' : 'translate-x-0'
        }`}
      >
        {/* Category Icon */}
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
          style={{ backgroundColor: category?.color ?? '#64748b' }}
        >
          <CategoryIcon name={category?.icon ?? 'tag'} className="h-5 w-5" />
        </div>

        {/* Main Info */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {getCategoryDisplayName(category, lang)}
            </p>
            {transaction.recurringRuleId && (
              <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                <Repeat className="h-2.5 w-2.5" aria-hidden="true" />
                {t.transactions.recurringBadge}
              </span>
            )}
          </div>

          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            {showDate && <span>{formatDisplayDate(transaction.date, lang, burmeseDigits)}</span>}
            {transaction.note && <span className="truncate">{transaction.note}</span>}
            {transaction.tags.length > 0 && (
              <span className="truncate text-slate-400 dark:text-slate-500">
                {transaction.tags.map((tag) => `#${tag}`).join(' ')}
              </span>
            )}
          </div>
        </div>

        {/* Amounts */}
        <div className="shrink-0 text-right">
          <p
            className={`text-sm font-bold tabular-nums ${
              isIncome
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {isIncome ? '+' : '-'}
            {formatMoney(transaction.originalAmount, transaction.currency, settings.currencies, {
              burmeseNumerals: burmeseDigits,
            })}
          </p>
          {isForeign && (
            <p className="text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
              ≈{' '}
              {formatMoney(transaction.baseAmount, settings.baseCurrency, settings.currencies, {
                burmeseNumerals: burmeseDigits,
              })}
            </p>
          )}
        </div>

        {/* Desktop / accessible action buttons */}
        {(onEdit || onDelete) && (
          <div className="hidden shrink-0 items-center gap-1 sm:flex">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(transaction)}
                aria-label={t.common.edit}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(transaction)}
                aria-label={t.common.delete}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile swipe-revealed actions */}
      {(onEdit || onDelete) && swipedOpen && (
        <div className="absolute inset-y-0 right-0 flex w-28 sm:hidden">
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                setSwipedOpen(false);
                onEdit(transaction);
              }}
              aria-label={t.common.edit}
              className="flex flex-1 items-center justify-center bg-slate-700 text-white"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => {
                setSwipedOpen(false);
                onDelete(transaction);
              }}
              aria-label={t.common.delete}
              className="flex flex-1 items-center justify-center bg-rose-600 text-white"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
