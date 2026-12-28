import React, { useState } from 'react';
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

export const SettingsView: React.FC = () => {
  const {
    theme,
    setTheme,
    resetOnboarding,
    resetAllData,
    exportBackupJson,
    importBackupJson,
  } = useFinance();

  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [copiedExport, setCopiedExport] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleDownloadBackup = () => {
    const jsonStr = exportBackupJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aura-ledger-backup-${new Date().toISOString().split('T')[0]}.json`;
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
      if (content) {
        const success = importBackupJson(content);
        if (success) {
          setImportStatus('Backup data restored successfully!');
          setTimeout(() => setImportStatus(null), 3000);
        } else {
          setImportStatus('Invalid JSON backup file format.');
        }
      }
    };
    reader.readAsText(file);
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

      {/* Backup & Data Export */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
            Data Portability & Backup
          </h2>
          <p className="text-xs text-zinc-500">
            All data is saved locally on your device. Export a full JSON snapshot or restore previous records anytime.
          </p>
        </div>

        {importStatus && (
          <div className="p-3 bg-zinc-100 dark:bg-zinc-800 rounded-lg text-xs font-medium text-zinc-800 dark:text-zinc-200 flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-500" />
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
            Remove all saved fund sources, plans, expenses, loans, and wishlist items from this browser.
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
        message="This permanently removes all saved financial data from this browser. You can export a backup first from the Data Portability section."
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
