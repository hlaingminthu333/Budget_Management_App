import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  Budget,
  Category,
  Goal,
  GoalContribution,
  Transaction,
  TransactionType,
} from '../types/models';
import {
  budgetRepository,
  categoryRepository,
  goalRepository,
  transactionRepository,
} from '../db/repositories';
import { useSettings } from './SettingsContext';

interface UndoState {
  transaction: Transaction;
  message: string;
}

interface DataContextValue {
  transactions: Transaction[];
  categories: Category[];
  categoriesMap: Map<string, Category>;
  budgets: Budget[];
  goals: Goal[];
  goalContributions: GoalContribution[];
  loading: boolean;
  quickAddOpen: boolean;
  editingTransaction: Transaction | null;
  quickAddInitialType: TransactionType;
  undoState: UndoState | null;
  refreshData: () => Promise<void>;
  saveTransaction: (tx: Transaction) => Promise<Transaction>;
  deleteTransaction: (tx: Transaction, deletedLabel: string) => Promise<void>;
  undoDelete: () => Promise<void>;
  dismissUndo: () => void;
  saveCategory: (cat: Category) => Promise<Category>;
  setCategoryArchived: (id: string, archived: boolean) => Promise<void>;
  upsertBudget: (budget: Budget) => Promise<Budget>;
  removeBudget: (id: string) => Promise<void>;
  copyLastMonthBudgets: (fromMonthKey: string, toMonthKey: string) => Promise<number>;
  openQuickAdd: (txToEdit?: Transaction | null, initialType?: TransactionType) => void;
  closeQuickAdd: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { refreshSettings } = useSettings();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalContributions, setGoalContributions] = useState<GoalContribution[]>([]);
  const [loading, setLoading] = useState(true);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [quickAddInitialType, setQuickAddInitialType] = useState<TransactionType>('expense');
  const [undoState, setUndoState] = useState<UndoState | null>(null);
  const undoTimerRef = useRef<number | null>(null);

  const refreshData = useCallback(async () => {
    const [txs, cats, bds, gls, contribs] = await Promise.all([
      transactionRepository.listAll(),
      categoryRepository.listAll(),
      budgetRepository.listAll(),
      goalRepository.listGoals(),
      goalRepository.listContributions(),
    ]);
    setTransactions(txs);
    setCategories(cats);
    setBudgets(bds);
    setGoals(gls);
    setGoalContributions(contribs);
  }, []);

  useEffect(() => {
    void refreshData().finally(() => setLoading(false));
  }, [refreshData]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  const categoriesMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) {
      map.set(c.id, c);
    }
    return map;
  }, [categories]);

  const saveTransaction = useCallback(
    async (tx: Transaction) => {
      const saved = await transactionRepository.save(tx);
      await Promise.all([refreshData(), refreshSettings()]);
      return saved;
    },
    [refreshData, refreshSettings]
  );

  const deleteTransaction = useCallback(
    async (tx: Transaction, deletedLabel: string) => {
      await transactionRepository.remove(tx.id);
      await Promise.all([refreshData(), refreshSettings()]);

      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
      setUndoState({ transaction: tx, message: deletedLabel });
      undoTimerRef.current = window.setTimeout(() => {
        setUndoState(null);
      }, 6000);
    },
    [refreshData, refreshSettings]
  );

  const undoDelete = useCallback(async () => {
    if (!undoState) return;
    const txToRestore = undoState.transaction;
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoState(null);
    await transactionRepository.save(txToRestore);
    await Promise.all([refreshData(), refreshSettings()]);
  }, [undoState, refreshData, refreshSettings]);

  const dismissUndo = useCallback(() => {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoState(null);
  }, []);

  const saveCategory = useCallback(
    async (cat: Category) => {
      const saved = await categoryRepository.save(cat);
      await refreshData();
      return saved;
    },
    [refreshData]
  );

  const setCategoryArchived = useCallback(
    async (id: string, archived: boolean) => {
      await categoryRepository.setArchived(id, archived);
      await refreshData();
    },
    [refreshData]
  );

  const upsertBudget = useCallback(
    async (budget: Budget) => {
      const saved = await budgetRepository.upsert(budget);
      await refreshData();
      return saved;
    },
    [refreshData]
  );

  const removeBudget = useCallback(
    async (id: string) => {
      await budgetRepository.remove(id);
      await refreshData();
    },
    [refreshData]
  );

  const copyLastMonthBudgets = useCallback(
    async (fromMonthKey: string, toMonthKey: string) => {
      const copied = await budgetRepository.copyMonthBudgets(fromMonthKey, toMonthKey);
      if (copied > 0) await refreshData();
      return copied;
    },
    [refreshData]
  );

  const openQuickAdd = useCallback(
    (txToEdit: Transaction | null = null, initialType: TransactionType = 'expense') => {
      setEditingTransaction(txToEdit);
      setQuickAddInitialType(txToEdit ? txToEdit.type : initialType);
      setQuickAddOpen(true);
    },
    []
  );

  const closeQuickAdd = useCallback(() => {
    setQuickAddOpen(false);
    setEditingTransaction(null);
  }, []);

  return (
    <DataContext.Provider
      value={{
        transactions,
        categories,
        categoriesMap,
        budgets,
        goals,
        goalContributions,
        loading,
        quickAddOpen,
        editingTransaction,
        quickAddInitialType,
        undoState,
        refreshData,
        saveTransaction,
        deleteTransaction,
        undoDelete,
        dismissUndo,
        saveCategory,
        setCategoryArchived,
        upsertBudget,
        removeBudget,
        copyLastMonthBudgets,
        openQuickAdd,
        closeQuickAdd,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useData must be used inside DataProvider');
  }
  return ctx;
}
