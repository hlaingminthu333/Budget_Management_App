import { Pencil, Trash2 } from 'lucide-react';
import type { BudgetProgressItem } from '../../utils/analytics';
import { useSettings } from '../../context/SettingsContext';
import { useT } from '../../i18n';
import { formatMoney, toBurmeseNumerals } from '../../utils/money';
import { getCategoryDisplayName } from '../../utils/transactionFilters';
import { CategoryIcon } from '../common/CategoryIcon';

interface BudgetProgressCardProps {
  item: BudgetProgressItem;
  onEdit?: () => void;
  onRemove?: () => void;
}

export function BudgetProgressCard({ item, onEdit, onRemove }: BudgetProgressCardProps) {
  const { settings } = useSettings();
  const { t, lang } = useT();
  const burmeseDigits = lang === 'my' && settings.burmeseNumerals;

  const barWidth = Math.min(item.percentUsed, 100);
  const barColorClass =
    item.health === 'over'
      ? 'bg-rose-600 dark:bg-rose-500'
      : item.health === 'warning'
      ? 'bg-amber-500 dark:bg-amber-400'
      : 'bg-teal-600 dark:bg-teal-500';

  const badgeClass =
    item.health === 'over'
      ? 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
      : item.health === 'warning'
      ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
      : 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300';

  const pctDisplay = burmeseDigits
    ? `${toBurmeseNumerals(String(item.percentUsed))}%`
    : `${item.percentUsed}%`;

  const isOver = item.remainingBase < 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: item.category?.color ?? '#64748b' }}
          >
            <CategoryIcon name={item.category?.icon ?? 'tag'} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {getCategoryDisplayName(item.category, lang)}
            </p>
            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
              {formatMoney(item.spentBase, settings.baseCurrency, settings.currencies, {
                burmeseNumerals: burmeseDigits,
              })}{' '}
              /{' '}
              {formatMoney(item.limitBase, settings.baseCurrency, settings.currencies, {
                burmeseNumerals: burmeseDigits,
              })}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className={`rounded-lg px-2 py-1 text-xs font-bold tabular-nums ${badgeClass}`}>
            {pctDisplay}
          </span>
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={t.budgets.editBudget}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              aria-label={t.budgets.removeBudget}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
          style={{ width: `${barWidth}%` }}
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-xs">
        <span
          className={`font-medium tabular-nums ${
            isOver ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {isOver ? t.budgets.overByLabel : t.budgets.remainingLabel}:{' '}
          {formatMoney(Math.abs(item.remainingBase), settings.baseCurrency, settings.currencies, {
            burmeseNumerals: burmeseDigits,
          })}
        </span>
        <span className="text-slate-400 dark:text-slate-500">
          {pctDisplay} {t.budgets.usedLabel}
        </span>
      </div>
    </div>
  );
}
