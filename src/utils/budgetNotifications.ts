import type { BudgetProgressItem } from './analytics';
import type { CurrencyConfig, Language } from '../types/models';
import { formatMoney } from './money';
import { getCategoryDisplayName } from './transactionFilters';

const NOTIFIED_KEY = 'kyatkeeper-budget-notified-v1';

function getNotifiedSet(): Set<string> {
  try {
    const raw = sessionStorage.getItem(NOTIFIED_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw) as string[]);
  } catch {
    return new Set();
  }
}

function saveNotifiedSet(set: Set<string>): void {
  try {
    sessionStorage.setItem(NOTIFIED_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // ignore storage failures
  }
}

/**
 * Fires a browser notification when permission is granted and a category crosses 80% or 100%,
 * deduplicated per category + month + threshold in the current session.
 */
export function notifyBudgetAlertsIfPermitted(
  statuses: BudgetProgressItem[],
  monthKey: string,
  lang: Language,
  baseCurrency: string,
  currencies: CurrencyConfig[]
): void {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return;
  }

  const notified = getNotifiedSet();
  let changed = false;

  for (const item of statuses) {
    if (item.health === 'normal') continue;
    const threshold = item.health === 'over' ? '100' : '80';
    const key = `${monthKey}:${item.budget.categoryId}:${threshold}`;
    if (notified.has(key)) continue;

    const catName = getCategoryDisplayName(item.category, lang);
    const spentText = formatMoney(item.spentBase, baseCurrency, currencies);
    const limitText = formatMoney(item.limitBase, baseCurrency, currencies);

    const title =
      item.health === 'over'
        ? `KyatKeeper: ${catName} over budget (${item.percentUsed}%)`
        : `KyatKeeper: ${catName} at ${item.percentUsed}% of budget`;

    try {
      new Notification(title, {
        body: `${spentText} / ${limitText}`,
        tag: key,
      });
      notified.add(key);
      changed = true;
    } catch {
      // ignore environments where Notification constructor is restricted
    }
  }

  if (changed) {
    saveNotifiedSet(notified);
  }
}
