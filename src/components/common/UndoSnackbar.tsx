import { RotateCcw, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useT } from '../../i18n';

export function UndoSnackbar() {
  const { undoState, undoDelete, dismissUndo } = useData();
  const { t } = useT();

  if (!undoState) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm text-white shadow-xl dark:border dark:border-slate-700 dark:bg-slate-800 md:bottom-6"
    >
      <span className="truncate font-medium">{undoState.message}</span>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={() => void undoDelete()}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-teal-500/20 px-3 py-1.5 text-xs font-semibold text-teal-300 transition hover:bg-teal-500/30"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {t.common.undo}
        </button>
        <button
          type="button"
          onClick={dismissUndo}
          aria-label={t.common.close}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
