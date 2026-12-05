import { Sparkles } from 'lucide-react';
import { useT } from '../i18n';

interface PlaceholderPageProps {
  title: string;
  phaseLabel: string;
}

export function PlaceholderPage({ title, phaseLabel }: PlaceholderPageProps) {
  const { t } = useT();

  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400">
        <Sparkles className="h-6 w-6" aria-hidden="true" />
      </div>
      <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
        {phaseLabel}
      </span>
      <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-100">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        {t.common.comingSoon}
      </p>
    </div>
  );
}
