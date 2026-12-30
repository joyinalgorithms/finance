import React, { useEffect, useState } from 'react';
import { 
  Sun, 
  Moon, 
  RotateCcw, 
  Download, 
  Upload, 
  Shield, 
  Database, 
  Check, 
  AlertCircle 
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { ConfirmModal } from '../common/ConfirmModal';
import { getLocalDateKey, roundMoney } from '../../utils/financeMath';

export const SettingsView: React.FC = () => {
  const {
    theme,
    setTheme,
    resetOnboarding,
    resetAllData,
    exportBackupJson,
    importBackupJson,
    creditLiabilities,
    setCreditLiabilities,
    debtLiabilities,
    setDebtLiabilities,
    lentAmount,
    setLentAmount,
    fundSources,
    emergencyFundSourceId,
    setEmergencyFundSourceId,
  } = useFinance();
  const assetFundSources = fundSources.filter(source => source.type !== 'credit_card');

  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [copiedExport, setCopiedExport] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [creditBalanceInput, setCreditBalanceInput] = useState(String(creditLiabilities));
  const [otherDebtInput, setOtherDebtInput] = useState(String(debtLiabilities));
  const [lentInput, setLentInput] = useState(String(lentAmount));
  const [liabilityError, setLiabilityError] = useState('');

  useEffect(() => {
    setCreditBalanceInput(String(creditLiabilities));
    setOtherDebtInput(String(debtLiabilities));
    setLentInput(String(lentAmount));
  }, [creditLiabilities, debtLiabilities, lentAmount]);

  const handleSaveLiabilities = (event: React.FormEvent) => {
    event.preventDefault();
    const credit = roundMoney(Number(creditBalanceInput));
    const debt = roundMoney(Number(otherDebtInput));
    const lent = roundMoney(Number(lentInput));
    if (
      !Number.isFinite(credit) || credit < 0 ||
      !Number.isFinite(debt) || debt < 0 ||
      !Number.isFinite(lent) || lent < 0
    ) {
      setLiabilityError('Enter valid amounts of zero or greater.');
      return;
    }
    setCreditLiabilities(credit);
    setDebtLiabilities(debt);
    setLentAmount(lent);
    setLiabilityError('');
  };

  const handleDownloadBackup = () => {
    const jsonStr = exportBackupJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aura-ledger-backup-${getLocalDateKey()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setCopiedExport(true);
    setTimeout(() => setCopiedExport(false), 2000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      const content = event.target?.result as string;
      if (typeof content !== 'string' || !content) {
        setImportStatus('Invalid JSON backup file format.');
        return;
      }
      const success = importBackupJson(content);
      if (success) {
        setImportStatus('Backup data restored successfully!');
        setTimeout(() => setImportStatus(null), 3000);
      } else {
        setImportStatus('Invalid JSON backup file format.');
      }
    };
    reader.onerror = () => setImportStatus('Unable to read the selected backup file.');
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl pb-16">
      {/* Header */}
      <div>
        <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
          Preferences & System Management
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
          Settings
        </h1>
        <p className="text-xs sm:text-sm text-zinc-500 mt-1">
          Configure appearance, manage fund onboarding, and export or restore your personal financial records.
        </p>
      </div>

      {/* Theme Setting */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Interface Theme & Appearance
          </h2>
          <p className="text-xs text-zinc-500">
            High-contrast monochrome white & black aesthetic.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-sm">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center justify-center gap-2.5 p-3 rounded-xl border text-xs font-semibold transition-all ${
              theme === 'light'
                ? 'border-zinc-900 dark:border-white bg-zinc-50 dark:bg-zinc-800 shadow-xs text-zinc-950 dark:text-white'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <Sun className="w-4 h-4 text-amber-500" />
            <span>Light Mode</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center justify-center gap-2.5 p-3 rounded-xl border text-xs font-semibold transition-all ${
              theme === 'dark'
                ? 'border-zinc-900 dark:border-white bg-zinc-50 dark:bg-zinc-800 shadow-xs text-zinc-950 dark:text-white'
                : 'border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <Moon className="w-4 h-4 text-[#92A8D1]" />
            <span>Dark Mode</span>
          </button>
        </div>
      </div>

      {/* Onboarding Setup */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Re-run Fund Source Onboarding
          </h2>
          <p className="text-xs text-zinc-500">
            Open the initial account selector to re-select MariBank, Maya, GCash, Landbank, BDO, and set balances.
          </p>
        </div>

        <button
          type="button"
          onClick={resetOnboarding}
          className="px-4 py-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          Launch Onboarding Wizard
        </button>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Emergency Fund Account</h2>
          <p className="text-xs text-zinc-500">
            The dashboard uses this account balance for emergency-fund coverage. Auto-detect looks for MariBank or an account named “emergency.”
          </p>
        </div>
        <select
          value={assetFundSources.some(source => source.id === emergencyFundSourceId) ? emergencyFundSourceId || '' : ''}
          onChange={event => setEmergencyFundSourceId(event.target.value || null)}
          className="w-full max-w-md rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        >
          <option value="">Auto-detect emergency account</option>
          {assetFundSources.map(source => (
            <option key={source.id} value={source.id}>
              {source.name} ({source.type})
            </option>
          ))}
        </select>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Other Liabilities & Money Lent
          </h2>
          <p className="text-xs text-zinc-500">
            These manual balances are combined with tracked credit-card balances, active loans, and BNPL on the dashboard. Exclude any credit-card accounts, loans, or BNPL already tracked elsewhere.
          </p>
        </div>
        <form onSubmit={handleSaveLiabilities} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <span>Other credit liabilities (₱)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={creditBalanceInput}
                onChange={event => setCreditBalanceInput(event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <span>Other debt, excluding loans (₱)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={otherDebtInput}
                onChange={event => setOtherDebtInput(event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-zinc-600 dark:text-zinc-300">
              <span>Money lent (₱)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={lentInput}
                onChange={event => setLentInput(event.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-zinc-50 px-3 py-2 font-mono text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
              />
            </label>
          </div>
          {liabilityError && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {liabilityError}
            </p>
          )}
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
          >
            Save Liability Balances
          </button>
        </form>
      </div>

      {/* Backup & Data Export */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Data Portability & Backup
          </h2>
          <p className="text-xs text-zinc-500">
            Financial records are saved to your signed-in account. Export a full JSON backup or restore a previous snapshot anytime.
          </p>
        </div>

        {importStatus && (
          <div
            role={importStatus.startsWith('Invalid') || importStatus.startsWith('Unable') ? 'alert' : 'status'}
            className="p-3 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-xs font-medium text-zinc-800 dark:text-zinc-200 flex items-center gap-2"
          >
            {importStatus.startsWith('Invalid') || importStatus.startsWith('Unable')
              ? <AlertCircle className="w-4 h-4 text-rose-500" />
              : <Check className="w-4 h-4 text-emerald-500" />}
            <span>{importStatus}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{copiedExport ? 'Backup Exported!' : 'Export JSON Backup'}</span>
          </button>

          <label className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Restore JSON Backup</span>
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Data Reset */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-900/40 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-red-600 dark:text-red-400">
            Reset All Data
          </h2>
          <p className="text-xs text-zinc-500">
            Remove all fund sources, plans, expenses, loans, and wishlist items saved to your signed-in account.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsResetConfirmOpen(true)}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Clear All Financial Data</span>
        </button>
      </div>

      {/* Reset Confirmation Modal */}
      <ConfirmModal
        isOpen={isResetConfirmOpen}
        title="Clear All Financial Data?"
        message="This permanently removes all financial data saved to your signed-in account. Export a backup first from the Data Portability section if you may need these records later."
        confirmLabel="Clear All Data"
        onConfirm={() => {
          resetAllData();
          setIsResetConfirmOpen(false);
        }}
        onCancel={() => setIsResetConfirmOpen(false)}
      />
    </div>
  );
};
