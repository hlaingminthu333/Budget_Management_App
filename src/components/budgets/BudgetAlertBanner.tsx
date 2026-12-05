import { AlertTriangle, ShieldAlert } from 'lucide-react';
import type { BudgetProgressItem } from '../../utils/analytics';
import { useT } from '../../i18n';
import { useSettings } from '../../context/SettingsContext';
import { toBurmeseNumerals } from '../../utils/money';
import { getCategoryDisplayName } from '../../utils/transactionFilters';

interface BudgetAlertBannerProps {
  statuses: BudgetProgressItem[];
}

export function BudgetAlertBanner({ statuses }: BudgetAlertBannerProps) {
  const { settings } = useSettings();
  const { t, lang } = useT();
  const burmeseDigits = lang === 'my' && settings.burmeseNumerals;

  const overItems = statuses.filter((s) => s.health === 'over');
  const warningItems = statuses.filter((s) => s.health === 'warning');

  if (overItems.length === 0 && warningItems.length === 0) return null;

  const formatPct = (pct: number) =>
    burmeseDigits ? `${toBurmeseNumerals(String(pct))}%` : `${pct}%`;

  return (
    <div className="space-y-2.5">
      {overItems.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{t.budgets.alertOverTitle}</p>
            <p className="mt-0.5 text-xs text-rose-700 dark:text-rose-300">
              {overItems
                .map((i) => `${getCategoryDisplayName(i.category, lang)} (${formatPct(i.percentUsed)})`)
                .join(' · ')}
            </p>
          </div>
        </div>
      )}

      {warningItems.length > 0 && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/35 dark:text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{t.budgets.alertWarningTitle}</p>
            <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-300">
              {warningItems
                .map((i) => `${getCategoryDisplayName(i.category, lang)} (${formatPct(i.percentUsed)})`)
                .join(' · ')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
