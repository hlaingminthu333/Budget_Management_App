import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  Ellipsis,
  Home,
  Lock,
  PiggyBank,
  Plus,
  Repeat,
  Settings,
  Tags,
  Target,
  Wallet,
} from 'lucide-react';
import { useT } from '../../i18n';
import { useLock } from '../../context/LockContext';

interface AppShellProps {
  children: React.ReactNode;
  onQuickAddClick?: () => void;
}

export function AppShell({ children, onQuickAddClick }: AppShellProps) {
  const { t } = useT();
  const { isPinConfigured, lockNow } = useLock();
  const navigate = useNavigate();

  const primaryNav = [
    { to: '/', label: t.nav.home, icon: Home, end: true },
    { to: '/transactions', label: t.nav.transactions, icon: ArrowLeftRight, end: false },
    { to: '/budgets', label: t.nav.budgets, icon: PiggyBank, end: false },
    { to: '/goals', label: t.nav.goals, icon: Target, end: false },
  ];

  const secondaryNav = [
    { to: '/recurring', label: t.nav.recurring, icon: Repeat },
    { to: '/reports', label: t.nav.reports, icon: BarChart3 },
    { to: '/categories', label: t.nav.categories, icon: Tags },
    { to: '/settings', label: t.nav.settings, icon: Settings },
  ];

  const handleAdd = () => {
    if (onQuickAddClick) {
      onQuickAddClick();
    } else {
      navigate('/transactions');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-slate-200 md:bg-white md:dark:border-slate-800 md:dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 dark:border-slate-800">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {t.app.name}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              MMK · Offline PWA
            </p>
          </div>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={handleAdd}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {t.nav.addTransaction}
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 pb-4">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className="my-3 border-t border-slate-100 dark:border-slate-800" />

          {secondaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-[44px] items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {isPinConfigured && (
          <div className="border-t border-slate-100 p-3 dark:border-slate-800">
            <button
              type="button"
              onClick={lockNow}
              className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.security.lockNow}</span>
            </button>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-1 flex-col">
        {/* Mobile Top Bar */}
        <header className="pt-safe sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 md:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {t.app.name}
            </span>
          </div>

          <div className="flex items-center gap-1">
            {isPinConfigured && (
              <button
                type="button"
                onClick={lockNow}
                aria-label={t.security.lockNow}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Lock className="h-5 w-5" />
              </button>
            )}
            <NavLink
              to="/settings"
              aria-label={t.nav.settings}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Settings className="h-5 w-5" />
            </NavLink>
          </div>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-4 sm:px-6 md:pb-10 md:pt-8">
          {children}
        </main>

        {/* Mobile Floating "+" Quick-Add Button */}
        <button
          type="button"
          onClick={handleAdd}
          aria-label={t.nav.addTransaction}
          className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-teal-600 text-white shadow-lg shadow-teal-600/30 transition hover:bg-teal-700 active:scale-95 md:hidden"
        >
          <Plus className="h-7 w-7" aria-hidden="true" />
        </button>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Mobile navigation"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
        >
          <div className="grid grid-cols-5">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition ${
                      isActive
                        ? 'text-teal-600 dark:text-teal-400'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`
                  }
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}

            <NavLink
              to="/more"
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition ${
                  isActive
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`
              }
            >
              <Ellipsis className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{t.nav.more}</span>
            </NavLink>
          </div>
        </nav>
      </div>
    </div>
  );
}
