import React, { useState } from 'react';
import { Delete, Lock, ShieldAlert, Unlock } from 'lucide-react';
import { useLock } from '../../context/LockContext';
import { useT } from '../../i18n';

export function PinLockScreen() {
  const { unlockWithPin, resetForgotPinAndClearData } = useLock();
  const { t } = useT();

  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [confirmingWipe, setConfirmingWipe] = useState(false);

  const handleDigit = (digit: string) => {
    if (pin.length >= 6 || checking) return;
    setError('');
    setPin((prev) => prev + digit);
  };

  const handleBackspace = () => {
    if (checking) return;
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (pin.length < 4 || checking) return;
    setChecking(true);
    setError('');
    try {
      const ok = await unlockWithPin(pin);
      if (!ok) {
        setError(t.security.wrongPin);
        setPin('');
      }
    } catch {
      setError(t.security.wrongPin);
    } finally {
      setChecking(false);
    }
  };

  const handleConfirmWipe = async () => {
    setConfirmingWipe(true);
    try {
      await resetForgotPinAndClearData();
      setShowForgotModal(false);
    } finally {
      setConfirmingWipe(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-8 dark:bg-slate-950">
      <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600/10 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            {t.security.pinTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t.security.pinSubtitle}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6">
          {/* PIN dots indicator + hidden/accessible input */}
          <div className="flex justify-center gap-3 py-3" aria-live="polite">
            {Array.from({ length: 6 }).map((_, idx) => {
              const filled = idx < pin.length;
              return (
                <span
                  key={idx}
                  className={`h-3.5 w-3.5 rounded-full border transition-all ${
                    filled
                      ? 'scale-110 border-teal-600 bg-teal-600 dark:border-teal-400 dark:bg-teal-400'
                      : 'border-slate-300 bg-transparent dark:border-slate-700'
                  }`}
                />
              );
            })}
          </div>

          <label htmlFor="pin-input" className="sr-only">
            {t.security.pinPlaceholder}
          </label>
          <input
            id="pin-input"
            type="password"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            value={pin}
            onChange={(e) => {
              const next = e.target.value.replace(/\D/g, '').slice(0, 6);
              setError('');
              setPin(next);
            }}
            placeholder={t.security.pinPlaceholder}
            autoComplete="off"
            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center text-lg tracking-widest text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />

          {error && (
            <p role="alert" className="mt-2 text-center text-sm font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          {/* Numeric keypad for quick mobile entry */}
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigit(digit)}
                className="flex min-h-[48px] items-center justify-center rounded-xl bg-slate-100 text-lg font-semibold text-slate-800 transition active:scale-95 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowForgotModal(true)}
              className="flex min-h-[48px] items-center justify-center rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {t.security.forgotPin}
            </button>
            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="flex min-h-[48px] items-center justify-center rounded-xl bg-slate-100 text-lg font-semibold text-slate-800 transition active:scale-95 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Backspace"
              className="flex min-h-[48px] items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition active:scale-95 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>

          <button
            type="submit"
            disabled={pin.length < 4 || checking}
            className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Unlock className="h-4 w-4" aria-hidden="true" />
            {t.security.unlock}
          </button>
        </form>

        <p className="mt-4 text-center text-xs leading-relaxed text-slate-400 dark:text-slate-500">
          {t.security.pinDisclaimer}
        </p>
      </div>

      {/* Forgot PIN Modal */}
      {showForgotModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-pin-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="forgot-pin-title"
                  className="text-base font-bold text-slate-900 dark:text-slate-100"
                >
                  {t.security.forgotPinTitle}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {t.security.forgotPinBody}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                disabled={confirmingWipe}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmWipe}
                disabled={confirmingWipe}
                className="min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {t.security.forgotPinConfirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
