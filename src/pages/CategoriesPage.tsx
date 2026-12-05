import React, { useMemo, useState } from 'react';
import { Archive, ArchiveRestore, Pencil, Plus, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useT } from '../i18n';
import { LOCAL_USER_ID, type Category, type TransactionType } from '../types/models';
import {
  CATEGORY_COLOR_PALETTE,
  CATEGORY_ICON_KEYS,
  CategoryIcon,
} from '../components/common/CategoryIcon';

export function CategoriesPage() {
  const { categories, saveCategory, setCategoryArchived } = useData();
  const { t, lang } = useT();

  const [activeType, setActiveType] = useState<TransactionType>('expense');
  const [showArchived, setShowArchived] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [nameEn, setNameEn] = useState('');
  const [nameMy, setNameMy] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [icon, setIcon] = useState('utensils');
  const [color, setColor] = useState('#0d9488');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const visibleCategories = useMemo(() => {
    return categories.filter(
      (c) => c.type === activeType && (showArchived || !c.archived)
    );
  }, [categories, activeType, showArchived]);

  const openNew = () => {
    setEditingCat(null);
    setNameEn('');
    setNameMy('');
    setType(activeType);
    setIcon(activeType === 'expense' ? 'tag' : 'coins');
    setColor(activeType === 'expense' ? '#0d9488' : '#16a34a');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditingCat(cat);
    setNameEn(cat.nameEn);
    setNameMy(cat.nameMy);
    setType(cat.type);
    setIcon(cat.icon);
    setColor(cat.color);
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameEn.trim() || !nameMy.trim()) {
      setError(t.categories.nameRequiredError);
      return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const record: Category = {
        id: editingCat?.id ?? `cat-${type}-${crypto.randomUUID().slice(0, 8)}`,
        userId: editingCat?.userId ?? LOCAL_USER_ID,
        type: editingCat?.type ?? type,
        nameEn: nameEn.trim(),
        nameMy: nameMy.trim(),
        icon,
        color,
        archived: editingCat?.archived ?? false,
        sortOrder: editingCat?.sortOrder ?? categories.length + 1,
        createdAt: editingCat?.createdAt ?? now,
        updatedAt: now,
      };
      await saveCategory(record);
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {t.categories.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t.categories.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {t.common.add}
        </button>
      </div>

      {/* Type Tabs + Archived Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full max-w-xs grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setActiveType('expense')}
            className={`min-h-[40px] rounded-xl text-sm font-semibold transition ${
              activeType === 'expense'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.transactions.expense}
          </button>
          <button
            type="button"
            onClick={() => setActiveType('income')}
            className={`min-h-[40px] rounded-xl text-sm font-semibold transition ${
              activeType === 'income'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.transactions.income}
          </button>
        </div>

        <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
          />
          {t.categories.showArchived}
        </label>
      </div>

      {/* Category List */}
      {visibleCategories.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
          {t.categories.emptyCategory}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {visibleCategories.map((cat) => (
            <div
              key={cat.id}
              className={`flex items-center justify-between gap-3 rounded-2xl border bg-white p-4 shadow-xs dark:bg-slate-900 ${
                cat.archived
                  ? 'border-slate-200/60 opacity-65 dark:border-slate-800/60'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: cat.color }}
                >
                  <CategoryIcon name={cat.icon} className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {lang === 'my' ? cat.nameMy : cat.nameEn}
                    </p>
                    {cat.archived && (
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        {t.categories.archivedBadge}
                      </span>
                    )}
                  </div>
                  <p className="myanmar-text truncate text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'my' ? cat.nameEn : cat.nameMy}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  aria-label={t.common.edit}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void setCategoryArchived(cat.id, !cat.archived)}
                  aria-label={cat.archived ? t.categories.unarchive : t.categories.archive}
                  title={cat.archived ? t.categories.unarchive : t.categories.archive}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  {cat.archived ? (
                    <ArchiveRestore className="h-4 w-4" />
                  ) : (
                    <Archive className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cat-modal-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:rounded-3xl">
            <div className="flex items-center justify-between">
              <h2
                id="cat-modal-title"
                className="text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                {editingCat ? t.categories.editTitle : t.categories.addTitle}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={t.common.close}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              {!editingCat && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t.categories.typeLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                    <button
                      type="button"
                      onClick={() => setType('expense')}
                      className={`min-h-[40px] rounded-lg text-sm font-semibold ${
                        type === 'expense'
                          ? 'bg-white text-rose-600 shadow-xs dark:bg-slate-900 dark:text-rose-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {t.transactions.expense}
                    </button>
                    <button
                      type="button"
                      onClick={() => setType('income')}
                      className={`min-h-[40px] rounded-lg text-sm font-semibold ${
                        type === 'income'
                          ? 'bg-white text-emerald-600 shadow-xs dark:bg-slate-900 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {t.transactions.income}
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="cat-name-en"
                  className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  {t.categories.nameEnLabel}
                </label>
                <input
                  id="cat-name-en"
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label
                  htmlFor="cat-name-my"
                  className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  {t.categories.nameMyLabel}
                </label>
                <input
                  id="cat-name-my"
                  type="text"
                  value={nameMy}
                  onChange={(e) => setNameMy(e.target.value)}
                  className="myanmar-text min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              {/* Color Picker */}
              <div>
                <span className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.categories.colorLabel}
                </span>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_COLOR_PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={c}
                      className={`h-9 w-9 rounded-full border-2 transition ${
                        color === c
                          ? 'scale-110 border-slate-900 dark:border-white'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              {/* Icon Picker */}
              <div>
                <span className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {t.categories.iconLabel}
                </span>
                <div className="grid grid-cols-6 gap-2">
                  {CATEGORY_ICON_KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setIcon(key)}
                      aria-label={key}
                      className={`flex h-11 items-center justify-center rounded-xl border transition ${
                        icon === key
                          ? 'border-teal-600 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-500/20 dark:text-teal-300'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <CategoryIcon name={key} className="h-5 w-5" />
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </p>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] flex-1 rounded-xl border border-slate-200 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[44px] flex-1 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {t.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
