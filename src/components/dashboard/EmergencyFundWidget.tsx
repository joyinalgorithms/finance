import React, { useState } from 'react';
import { ShieldCheck, Target, Edit3, Check, X } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';

interface EmergencyFundWidgetProps {
  currentBalance?: number;
  avgMonthlyExpenses?: number;
  monthsCoverage?: number;
  appTarget?: number;
  desiredTarget?: number | null;
  onUpdateDesiredTarget?: (val: number | null) => void;
}

export const EmergencyFundWidget: React.FC<EmergencyFundWidgetProps> = ({
  currentBalance = 0,
  avgMonthlyExpenses = 0,
  monthsCoverage = 0,
  appTarget = 0,
  desiredTarget = null,
  onUpdateDesiredTarget,
}) => {
  const [isEditingTarget, setIsEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState(desiredTarget ? String(desiredTarget) : '');

  const effectiveTarget = desiredTarget || appTarget;
  const progressPct = effectiveTarget > 0
    ? Math.min(100, Math.round((currentBalance / effectiveTarget) * 100))
    : 0;
  const gapToAppTarget = Math.max(0, appTarget - currentBalance);

  const handleSaveTarget = () => {
    const val = parseFloat(targetInput);
    if (!isNaN(val) && val > 0) {
      onUpdateDesiredTarget?.(val);
    } else {
      onUpdateDesiredTarget?.(null);
    }
    setIsEditingTarget(false);
  };

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-5 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <span>Emergency Fund</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Based on your emergency wallet, spending history, and your desired target
          </p>
        </div>

        <div className="text-right">
          <span className="text-[11px] text-zinc-400 block font-medium">Desired Emergency Fund</span>
          {desiredTarget ? (
            <span className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100">
              {formatCurrency(desiredTarget)}
            </span>
          ) : (
            <span className="text-xs text-zinc-400 italic">No amount chosen yet</span>
          )}
        </div>
      </div>

      {/* Main Target Balance & Progress */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-zinc-900 dark:text-zinc-100">
              {formatCurrency(currentBalance)}
            </span>
            <span className="text-xs font-medium text-zinc-500 font-mono">
              of {formatCurrency(appTarget)}
            </span>
          </div>
          <span className="text-xs font-bold font-mono text-sky-500 dark:text-sky-400">
            {progressPct}% of target
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
          <div 
            className="h-full rounded-full bg-sky-400 transition-all duration-700 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* 2x2 Analytical Data Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-y border-zinc-100 dark:border-zinc-800/80 text-xs">
        <div>
          <div className="text-zinc-400 text-[11px]">Avg Monthly Expenses</div>
          <div className="font-mono font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
            {formatCurrency(avgMonthlyExpenses)}
          </div>
        </div>

        <div>
          <div className="text-zinc-400 text-[11px]">Coverage</div>
          <div className="font-mono font-bold text-amber-500 dark:text-amber-400 mt-0.5">
            {monthsCoverage} months
          </div>
        </div>

        <div>
          <div className="text-zinc-400 text-[11px]">App Target (6 months)</div>
          <div className="font-mono font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
            {formatCurrency(appTarget)}
          </div>
        </div>

        <div>
          <div className="text-zinc-400 text-[11px] flex items-center justify-between">
            <span>Desired Target</span>
            <button
              onClick={() => setIsEditingTarget(!isEditingTarget)}
              className="text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              title="Set custom desired target"
            >
              <Edit3 className="w-3 h-3" />
            </button>
          </div>
          <div className="font-mono font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
            {desiredTarget ? formatCurrency(desiredTarget) : <span className="text-zinc-400 font-normal">Not set</span>}
          </div>
        </div>
      </div>

      {/* Inline Target Editor if toggled */}
      {isEditingTarget && (
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 flex items-center gap-2">
          <span className="text-xs text-zinc-500">Custom Target (₱):</span>
          <input
            type="number"
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value)}
            placeholder="e.g. 25000"
            className="flex-1 px-2.5 py-1 text-xs rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 font-mono"
          />
          <button
            onClick={handleSaveTarget}
            className="p-1.5 rounded-md bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
          >
            <Check className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsEditingTarget(false)}
            className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Gap to App Target Indicator */}
      <div className="flex items-center justify-between text-xs font-mono">
        <span className="text-zinc-500">Gap to App Target</span>
        <span className="font-bold text-rose-500 dark:text-rose-400">
          {formatCurrency(gapToAppTarget)}
        </span>
      </div>

      {/* Protective Shield Banner */}
      <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 flex items-center gap-2.5">
        <span className="text-base">🛡️</span>
        <span>
          {avgMonthlyExpenses > 0
            ? <>Your Emergency Fund wallet currently covers about <strong>{monthsCoverage} months</strong> of expenses.</>
            : 'Add expense records to calculate your emergency fund coverage.'}
        </span>
      </div>
    </div>
  );
};
