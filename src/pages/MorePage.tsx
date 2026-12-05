import { Link } from 'react-router-dom';
import { BarChart3, ChevronRight, Repeat, Settings, Tags } from 'lucide-react';
import { useT } from '../i18n';

export function MorePage() {
  const { t } = useT();

  const items = [
    {
      to: '/recurring',
      title: t.nav.recurring,
      description: t.more.recurringDesc,
      icon: Repeat,
      color: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400',
    },
    {
      to: '/reports',
      title: t.nav.reports,
      description: t.more.reportsDesc,
      icon: BarChart3,
      color: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400',
    },
    {
      to: '/categories',
      title: t.nav.categories,
      description: t.more.categoriesDesc,
      icon: Tags,
      color: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
    },
    {
      to: '/settings',
      title: t.nav.settings,
      description: t.more.settingsDesc,
      icon: Settings,
      color: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t.more.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.more.subtitle}</p>
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="flex min-h-[68px] items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
            >
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
