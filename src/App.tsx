import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { LockProvider, useLock } from './context/LockContext';
import { DataProvider, useData } from './context/DataContext';
import { AppShell } from './components/layout/AppShell';
import { PinLockScreen } from './components/security/PinLockScreen';
import { QuickAddTransactionSheet } from './components/transactions/QuickAddTransactionSheet';
import { UndoSnackbar } from './components/common/UndoSnackbar';
import { TransactionsPage } from './pages/TransactionsPage';
import { CategoriesPage } from './pages/CategoriesPage';
import { DashboardPage } from './pages/DashboardPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { SettingsPage } from './pages/SettingsPage';
import { MorePage } from './pages/MorePage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { useT } from './i18n';

function AppContent() {
  const { loading } = useSettings();
  const { isLocked } = useLock();
  const { openQuickAdd } = useData();
  const { t } = useT();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{t.app.loading}</p>
      </div>
    );
  }

  if (isLocked) {
    return <PinLockScreen />;
  }

  return (
    <>
      <AppShell onQuickAddClick={() => openQuickAdd(null, 'expense')}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/budgets" element={<BudgetsPage />} />
          <Route
            path="/goals"
            element={<PlaceholderPage title={t.nav.goals} phaseLabel="Phase 4" />}
          />
          <Route
            path="/recurring"
            element={<PlaceholderPage title={t.nav.recurring} phaseLabel="Phase 4" />}
          />
          <Route
            path="/reports"
            element={<PlaceholderPage title={t.nav.reports} phaseLabel="Phase 4" />}
          />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/more" element={<MorePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>

      <QuickAddTransactionSheet />
      <UndoSnackbar />
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <SettingsProvider>
        <LockProvider>
          <DataProvider>
            <AppContent />
          </DataProvider>
        </LockProvider>
      </SettingsProvider>
    </HashRouter>
  );
}
