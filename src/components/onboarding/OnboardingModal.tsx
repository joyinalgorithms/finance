import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Plus, Wallet, Building2, Landmark, DollarSign, Sparkles } from 'lucide-react';
import { FundSource } from '../../types/finance';
import { PRESET_FUND_SOURCES } from '../../data/mockData';
import { formatCurrency } from '../../utils/formatters';
import { BankLogo } from '../common/BankLogos';

interface OnboardingModalProps {
  isOpen: boolean;
  onComplete: (sources: FundSource[]) => void;
}

interface SelectedAccountState {
  id: string;
  name: string;
  type: 'bank' | 'ewallet' | 'cash';
  color: string;
  accountNumber?: string;
  balanceStr: string;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onComplete }) => {
  const [selectedAccounts, setSelectedAccounts] = useState<Record<string, SelectedAccountState>>({});

  const [customName, setCustomName] = useState('');
  const [customBalance, setCustomBalance] = useState('');
  const [customType, setCustomType] = useState<'bank' | 'ewallet' | 'cash'>('bank');
  const [showCustomForm, setShowCustomForm] = useState(false);

  useEffect(() => {
    if (isOpen) setSelectedAccounts({});
  }, [isOpen]);

  if (!isOpen) return null;

  const togglePreset = (preset: typeof PRESET_FUND_SOURCES[0]) => {
    setSelectedAccounts(prev => {
      const copy = { ...prev };
      if (copy[preset.id]) {
        delete copy[preset.id];
      } else {
        copy[preset.id] = {
          id: preset.id,
          name: preset.name,
          type: preset.type as any,
          color: preset.color || '#333333',
          accountNumber: preset.accountNumber,
          balanceStr: '0',
        };
      }
      return copy;
    });
  };

  const updateBalance = (id: string, value: string) => {
    setSelectedAccounts(prev => {
      if (!prev[id]) return prev;
      return {
        ...prev,
        [id]: {
          ...prev[id],
          balanceStr: value.replace(/[^0-9.]/g, ''),
        },
      };
    });
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const id = `custom_${Date.now()}`;
    setSelectedAccounts(prev => ({
      ...prev,
      [id]: {
        id,
        name: customName.trim(),
        type: customType,
        color: '#71717A',
        balanceStr: customBalance.replace(/[^0-9.]/g, '') || '0',
      },
    }));
    setCustomName('');
    setCustomBalance('');
    setShowCustomForm(false);
  };

  const handleSelectAllPresets = () => {
    const next: Record<string, SelectedAccountState> = {};
    PRESET_FUND_SOURCES.forEach(p => {
      next[p.id] = {
        id: p.id,
        name: p.name,
        type: p.type as any,
        color: p.color || '#333333',
        accountNumber: p.accountNumber,
        balanceStr: selectedAccounts[p.id]?.balanceStr || '0',
      };
    });
    setSelectedAccounts(next);
  };

  const totalCalculatedBalance = Object.values(selectedAccounts).reduce((sum, item) => {
    const val = parseFloat(item.balanceStr) || 0;
    return sum + val;
  }, 0);

  const handleSubmit = () => {
    const finalSources: FundSource[] = Object.values(selectedAccounts).map(item => ({
      id: item.id,
      name: item.name,
      type: item.type,
      balance: parseFloat(item.balanceStr) || 0,
      currency: 'PHP',
      accountNumber: item.accountNumber,
      color: item.color,
      isPreset: PRESET_FUND_SOURCES.some(p => p.id === item.id),
    }));

    onComplete(finalSources);
  };

  const getSourceIcon = (type: string, name: string) => {
    if (type === 'ewallet') return <Wallet className="w-4 h-4" />;
    if (type === 'cash') return <DollarSign className="w-4 h-4" />;
    return <Landmark className="w-4 h-4" />;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden my-8"
      >
        {/* Modal Header */}
        <div className="px-6 sm:px-8 pt-8 pb-6 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
                Step 1 of 1 · First-Time Setup
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                Connect Your Fund Sources
              </h2>
            </div>
            <button
              onClick={handleSelectAllPresets}
              className="text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 underline decoration-zinc-300 dark:decoration-zinc-700 underline-offset-4"
            >
              Select All Presets
            </button>
          </div>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Select the banks, digital accounts, and e-wallets where your funds reside. Set your starting balances so all expenses and transfers deduct cleanly in real-time.
          </p>
        </div>

        {/* Modal Body */}
        <div className="px-6 sm:px-8 py-6 max-h-[60vh] overflow-y-auto space-y-6">
          {/* Preset Buttons Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PRESET_FUND_SOURCES.map(preset => {
              const isSelected = !!selectedAccounts[preset.id];
              const currentBalanceStr = selectedAccounts[preset.id]?.balanceStr || '';

              return (
                <div
                  key={preset.id}
                  className={`border rounded-xl p-3.5 transition-all ${
                    isSelected
                      ? 'border-zinc-900 dark:border-white bg-zinc-50/70 dark:bg-zinc-800/60 shadow-xs'
                      : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 bg-white dark:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => togglePreset(preset)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0"
                    >
                      <BankLogo id={preset.id} name={preset.name} size="md" />
                      <div className="truncate">
                        <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                          {preset.name}
                        </div>
                        <div className="text-xs text-zinc-500 capitalize">
                          {preset.type === 'ewallet' ? 'E-Wallet' : preset.type === 'cash' ? 'Cash' : 'Bank'}
                          {preset.accountNumber && ` · ${preset.accountNumber}`}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePreset(preset)}
                      className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors shrink-0 ${
                        isSelected
                          ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900'
                          : 'border border-zinc-300 dark:border-zinc-700 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                  </div>

                  {/* Manual Balance Input when selected */}
                  {isSelected && (
                    <div className="mt-3 pt-3 border-t border-zinc-200/80 dark:border-zinc-700/80 flex items-center gap-2">
                      <span className="text-xs font-medium text-zinc-500 shrink-0">Starting Balance:</span>
                      <div className="relative flex-1">
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-zinc-400">
                          ₱
                        </span>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={currentBalanceStr}
                          onChange={e => updateBalance(preset.id, e.target.value)}
                          placeholder="0.00"
                          className="w-full pl-6 pr-2.5 py-1 text-sm font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md focus:outline-hidden focus:ring-1 focus:ring-zinc-900 dark:focus:ring-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Custom Accounts Section */}
          <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
            {!showCustomForm ? (
              <button
                type="button"
                onClick={() => setShowCustomForm(true)}
                className="flex items-center gap-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Add another custom bank or wallet</span>
              </button>
            ) : (
              <form onSubmit={handleAddCustom} className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-700 space-y-3">
                <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">Add Custom Fund Source</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Institution Name (e.g. Seabank)"
                    value={customName}
                    onChange={e => setCustomName(e.target.value)}
                    className="px-3 py-1.5 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                  />
                  <select
                    value={customType}
                    onChange={e => setCustomType(e.target.value as any)}
                    className="px-3 py-1.5 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                  >
                    <option value="bank">Bank</option>
                    <option value="ewallet">E-Wallet</option>
                    <option value="cash">Cash Fund</option>
                  </select>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400">₱</span>
                    <input
                      type="text"
                      placeholder="Balance (e.g. 5000)"
                      value={customBalance}
                      onChange={e => setCustomBalance(e.target.value)}
                      className="w-full pl-6 pr-3 py-1.5 text-sm font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCustomForm(false)}
                    className="px-3 py-1.5 text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 rounded-lg text-white"
                  >
                    Add Source
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 sm:px-8 py-5 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-zinc-500">Starting Net Worth</div>
            <div className="text-xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              {formatCurrency(totalCalculatedBalance)}
            </div>
            <div className="text-xs text-zinc-500">
              {Object.keys(selectedAccounts).length} account{Object.keys(selectedAccounts).length === 1 ? '' : 's'} connected
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSubmit}
              className="w-full sm:w-auto px-6 py-2.5 text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-xl transition-colors shadow-sm"
            >
              Continue to Finance Tracker
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
