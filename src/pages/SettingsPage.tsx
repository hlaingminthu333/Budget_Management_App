import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  HardDrive,
  Info,
  Languages,
  Lock,
  Monitor,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  Trash2,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useLock } from '../context/LockContext';
import { useT } from '../i18n';
import type { CurrencyConfig, ThemeMode } from '../types/models';
import { DEFAULT_CURRENCIES } from '../constants/currencies';
import { PinSetupModal } from '../components/security/PinSetupModal';

const BUILTIN_CURRENCY_CODES = new Set(DEFAULT_CURRENCIES.map((c) => c.code));

export function SettingsPage() {
  const { settings, hasTransactions, updateSettings } = useSettings();
  const { isPinConfigured, lockNow } = useLock();
  const { t, lang, setLanguage } = useT();

  const [pinModalMode, setPinModalMode] = useState<'setup' | 'change' | 'disable' | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  // Add custom currency state
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newSymbol, setNewSymbol] = useState('');
  const [newDecimals, setNewDecimals] = useState(2);
  const [newPosition, setNewPosition] = useState<'prefix' | 'suffix'>('prefix');
  const [newRate, setNewRate] = useState('');
  const [currencyError, setCurrencyError] = useState('');

  useEffect(() => {
    if (navigator.storage?.persisted) {
      void navigator.storage.persisted().then(setPersisted);
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 3500);
  };

  const handleRequestPersist = async () => {
    if (!navigator.storage?.persist) return;
    const granted = await navigator.storage.persist();
    setPersisted(granted);
  };

  const handleRateChange = (code: string, rawVal: string) => {
    const parsed = Number(rawVal);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    void updateSettings({
      defaultRates: {
        ...settings.defaultRates,
        [code]: parsed,
      },
    });
  };

  const handleAddCustomCurrency = async (e: React.FormEvent) => {
    e.preventDefault();
    setCurrencyError('');

    const code = newCode.trim().toUpperCase();
    const name = newName.trim();
    const symbol = newSymbol.trim();
    const rate = Number(newRate);

    if (!/^[A-Z]{2,5}$/.test(code) || !name || !symbol || !Number.isFinite(rate) || rate <= 0) {
      setCurrencyError(t.settings.currencyInvalidError);
      return;
    }
    if (settings.currencies.some((c) => c.code.toUpperCase() === code)) {
      setCurrencyError(t.settings.currencyExistsError);
      return;
    }

    const nextCurrency: CurrencyConfig = {
      code,
      name,
      symbol,
      decimals: newDecimals,
      position: newPosition,
    };

    await updateSettings({
      currencies: [...settings.currencies, nextCurrency],
      defaultRates: {
        ...settings.defaultRates,
        [code]: rate,
      },
    });

    setNewCode('');
    setNewName('');
    setNewSymbol('');
    setNewRate('');
    showToast(`${code} added`);
  };

  const handleRemoveCurrency = async (code: string) => {
    if (code === settings.baseCurrency || BUILTIN_CURRENCY_CODES.has(code)) return;
    const nextCurrencies = settings.currencies.filter((c) => c.code !== code);
    const nextRates = { ...settings.defaultRates };
    delete nextRates[code];
    await updateSettings({
      currencies: nextCurrencies,
      defaultRates: nextRates,
    });
  };

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: t.settings.themeLight, icon: Sun },
    { value: 'dark', label: t.settings.themeDark, icon: Moon },
    { value: 'system', label: t.settings.themeSystem, icon: Monitor },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t.settings.subtitle}</p>
      </div>

      {toastMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Language & Appearance */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2.5">
          <Languages className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.appearanceSection}
          </h2>
        </div>

        <div className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.settings.languageLabel}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void setLanguage('en')}
                className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  lang === 'en'
                    ? 'border-teal-600 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-500/15 dark:text-teal-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {t.settings.languageEn}
              </button>
              <button
                type="button"
                onClick={() => void setLanguage('my')}
                className={`myanmar-text min-h-[44px] rounded-xl border px-4 py-2 text-sm font-medium transition ${
                  lang === 'my'
                    ? 'border-teal-600 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-500/15 dark:text-teal-300'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {t.settings.languageMy}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {t.settings.burmeseNumeralsLabel}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {t.settings.burmeseNumeralsHint}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.burmeseNumerals}
              onClick={() => void updateSettings({ burmeseNumerals: !settings.burmeseNumerals })}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${
                settings.burmeseNumerals ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                  settings.burmeseNumerals ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.settings.themeLabel}
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {themeOptions.map((opt) => {
                const Icon = opt.icon;
                const active = settings.theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => void updateSettings({ theme: opt.value })}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                      active
                        ? 'border-teal-600 bg-teal-50 text-teal-700 dark:border-teal-400 dark:bg-teal-500/15 dark:text-teal-300'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Base Currency, Default Rates & Custom Currencies */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2.5">
          <Coins className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.currencySection}
          </h2>
        </div>

        <div className="space-y-6">
          <div>
            <label
              htmlFor="base-currency-select"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t.settings.baseCurrencyLabel}
            </label>
            <select
              id="base-currency-select"
              disabled={hasTransactions}
              value={settings.baseCurrency}
              onChange={(e) => void updateSettings({ baseCurrency: e.target.value })}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {settings.currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.name} ({c.symbol})
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {hasTransactions ? t.settings.baseCurrencyLockedHint : t.settings.baseCurrencyUnlockedHint}
            </p>
          </div>

          {/* Default Exchange Rates */}
          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.settings.defaultRatesTitle}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {t.settings.defaultRatesHint}
            </p>

            <div className="mt-3 space-y-2.5">
              {settings.currencies
                .filter((c) => c.code !== settings.baseCurrency)
                .map((c) => {
                  const isCustom = !BUILTIN_CURRENCY_CODES.has(c.code);
                  return (
                    <div
                      key={c.code}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                          1 {c.code} ({c.symbol})
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{c.name}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          aria-label={`${c.code} default rate`}
                          defaultValue={settings.defaultRates[c.code] ?? 1}
                          onBlur={(e) => handleRateChange(c.code, e.target.value)}
                          className="min-h-[40px] w-28 rounded-xl border border-slate-200 bg-white px-3 text-right text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {settings.baseCurrency}
                        </span>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => void handleRemoveCurrency(c.code)}
                            aria-label={`${t.common.delete} ${c.code}`}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Add Custom Currency */}
          <form
            onSubmit={handleAddCustomCurrency}
            className="border-t border-slate-100 pt-4 dark:border-slate-800"
          >
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t.settings.addCurrencyTitle}
            </h3>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.settings.currencyCodeLabel}
                </label>
                <input
                  type="text"
                  maxLength={5}
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  placeholder="AUD"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.settings.currencyNameLabel}
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Australian Dollar"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.settings.currencySymbolLabel}
                </label>
                <input
                  type="text"
                  maxLength={5}
                  value={newSymbol}
                  onChange={(e) => setNewSymbol(e.target.value)}
                  placeholder="A$"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.settings.currencyDecimalsLabel}
                </label>
                <select
                  value={newDecimals}
                  onChange={(e) => setNewDecimals(Number(e.target.value))}
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value={2}>2 (0.00)</option>
                  <option value={0}>0 (Integer)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.settings.currencyPositionLabel}
                </label>
                <select
                  value={newPosition}
                  onChange={(e) => setNewPosition(e.target.value as 'prefix' | 'suffix')}
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="prefix">{t.settings.positionPrefix}</option>
                  <option value="suffix">{t.settings.positionSuffix}</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.settings.currencyDefaultRateLabel}
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={newRate}
                  onChange={(e) => setNewRate(e.target.value)}
                  placeholder="2900"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            {currencyError && (
              <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                {currencyError}
              </p>
            )}

            <button
              type="submit"
              className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {t.settings.addCurrencyBtn}
            </button>
          </form>
        </div>
      </section>

      {/* Security / PIN Lock */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.securitySection}
          </h2>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {t.settings.pinStatusLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isPinConfigured ? t.settings.pinEnabled : t.settings.pinDisabledStatus}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {!isPinConfigured ? (
                <button
                  type="button"
                  onClick={() => setPinModalMode('setup')}
                  className="min-h-[44px] rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                >
                  {t.common.enable}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={lockNow}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    {t.security.lockNow}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPinModalMode('change')}
                    className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    {t.common.change}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPinModalMode('disable')}
                    className="min-h-[44px] rounded-xl border border-rose-200 px-3.5 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    {t.common.disable}
                  </button>
                </>
              )}
            </div>
          </div>

          {isPinConfigured && (
            <div>
              <label
                htmlFor="lock-timeout-select"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.settings.lockTimeoutLabel}
              </label>
              <select
                id="lock-timeout-select"
                value={settings.lockTimeoutMinutes}
                onChange={(e) =>
                  void updateSettings({ lockTimeoutMinutes: Number(e.target.value) })
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value={0}>{t.settings.timeoutImmediate}</option>
                <option value={1}>1 {t.settings.timeoutMinutes}</option>
                <option value={5}>5 {t.settings.timeoutMinutes}</option>
                <option value={15}>15 {t.settings.timeoutMinutes}</option>
                <option value={30}>30 {t.settings.timeoutMinutes}</option>
              </select>
            </div>
          )}

          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {t.security.pinDisclaimer}
          </p>
        </div>
      </section>

      {/* Device Storage & Persistence */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center gap-2.5">
          <HardDrive className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.storageSection}
          </h2>
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {t.settings.persistentStorageLabel}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {persisted ? t.settings.persistentGranted : t.settings.persistentNotGranted}
              </p>
            </div>

            {!persisted && (
              <button
                type="button"
                onClick={handleRequestPersist}
                className="min-h-[44px] rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.settings.requestPersistBtn}
              </button>
            )}
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.settings.dataWarning}</span>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2.5">
          <Info className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.settings.aboutSection}
          </h2>
        </div>
        <div className="space-y-1.5 text-sm text-slate-600 dark:text-slate-400">
          <p>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {t.settings.versionLabel}:
            </span>{' '}
            1.0.0
          </p>
          <p className="text-xs leading-relaxed">{t.settings.futureSyncNote}</p>
        </div>
      </section>

      {pinModalMode && (
        <PinSetupModal
          mode={pinModalMode}
          onClose={() => setPinModalMode(null)}
          onSuccess={showToast}
        />
      )}
    </div>
  );
}
