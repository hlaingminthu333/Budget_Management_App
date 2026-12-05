import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useLock } from '../../context/LockContext';
import { useSettings } from '../../context/SettingsContext';
import { useT } from '../../i18n';
import { isValidPinFormat, verifyPin } from '../../utils/crypto';

interface PinSetupModalProps {
  mode: 'setup' | 'change' | 'disable';
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function PinSetupModal({ mode, onClose, onSuccess }: PinSetupModalProps) {
  const { settings } = useSettings();
  const { setPin, disablePin } = useLock();
  const { t } = useT();

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      if (mode === 'change' || mode === 'disable') {
        if (!settings.pinSalt || !settings.pinHash) {
          setError(t.security.pinCurrentError);
          return;
        }
        const ok = await verifyPin(currentPin, settings.pinSalt, settings.pinHash);
        if (!ok) {
          setError(t.security.pinCurrentError);
          return;
        }
      }

      if (mode === 'disable') {
        await disablePin();
        onSuccess(t.security.pinDisabled);
        onClose();
        return;
      }

      if (!isValidPinFormat(newPin)) {
        setError(t.security.pinFormatError);
        return;
      }
      if (newPin !== confirmPin) {
        setError(t.security.pinMismatchError);
        return;
      }

      await setPin(newPin);
      onSuccess(t.security.pinSaved);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const title =
    mode === 'disable'
      ? t.common.disable
      : mode === 'change'
      ? t.security.changePinTitle
      : t.security.setupPinTitle;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 id="pin-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {(mode === 'change' || mode === 'disable') && (
            <div>
              <label
                htmlFor="current-pin"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.security.currentPinLabel}
              </label>
              <input
                id="current-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={currentPin}
                onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                required
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base tracking-widest dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          )}

          {mode !== 'disable' && (
            <>
              <div>
                <label
                  htmlFor="new-pin"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.security.newPinLabel}
                </label>
                <input
                  id="new-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base tracking-widest dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-pin"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.security.confirmPinLabel}
                </label>
                <input
                  id="confirm-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-base tracking-widest dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </>
          )}

          {error && (
            <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {t.security.pinDisclaimer}
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
                mode === 'disable'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-teal-600 hover:bg-teal-700'
              }`}
            >
              {mode === 'disable' ? t.common.disable : t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
