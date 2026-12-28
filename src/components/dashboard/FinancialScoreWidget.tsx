import React from 'react';
import { ShieldAlert, TrendingUp, CheckCircle, AlertTriangle } from 'lucide-react';

interface FinancialScoreWidgetProps {
  score?: number;
  savingsRate?: number;
  spendingRate?: number;
  budgetAdherence?: number;
  hasData: boolean;
}

export const FinancialScoreWidget: React.FC<FinancialScoreWidgetProps> = ({
  score = 0,
  savingsRate = 0,
  spendingRate = 0,
  budgetAdherence = 0,
  hasData,
}) => {
  // Score badge & color
  const getScoreStatus = (val: number) => {
    if (val >= 80) return { label: 'Excellent', color: 'text-emerald-500', bg: 'bg-emerald-500/10' };
    if (val >= 60) return { label: 'Good Standing', color: 'text-sky-500', bg: 'bg-sky-500/10' };
    if (val >= 40) return { label: 'Needs Work', color: 'text-amber-500', bg: 'bg-amber-500/10' };
    return { label: 'Critical Attention', color: 'text-rose-500', bg: 'bg-rose-500/10' };
  };

  const status = hasData
    ? getScoreStatus(score)
    : { label: 'No data yet', color: 'text-zinc-500', bg: 'bg-zinc-500/10' };

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-5 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <span>Financial Score</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            {hasData
              ? 'Calculated from budget adherence, savings rate, and emergency coverage'
              : 'Add income and expenses to calculate your score'}
          </p>
        </div>

        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${status.bg} ${status.color}`}>
          {status.label}
        </span>
      </div>

      {/* Main Score Display */}
      <div className="flex items-baseline gap-2">
        <span className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-zinc-900 dark:text-zinc-100">
          {hasData ? score : '—'}
        </span>
        <span className="text-sm font-semibold text-zinc-400">/ 100</span>
      </div>

      {/* Score Progress Track */}
      <div className="w-full h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
        <div 
          className="h-full rounded-full bg-gradient-to-r from-amber-500 via-amber-400 to-emerald-400 transition-all duration-1000 ease-out"
          style={{ width: `${hasData ? Math.min(100, Math.max(5, score)) : 0}%` }}
        />
      </div>

      {/* Sub-Metrics Progress Bars */}
      <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
        {/* Savings Rate */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 font-medium">Savings Rate</span>
            <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">{hasData ? `${savingsRate}%` : '—'}</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div 
              className="h-full rounded-full bg-sky-400 transition-all duration-700"
              style={{ width: `${hasData ? Math.min(100, savingsRate) : 0}%` }}
            />
          </div>
        </div>

        {/* Spending Rate */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 font-medium">Spending Rate</span>
            <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">{hasData ? `${spendingRate}%` : '—'}</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div 
              className="h-full rounded-full bg-emerald-400 transition-all duration-700"
              style={{ width: `${hasData ? Math.min(100, spendingRate) : 0}%` }}
            />
          </div>
        </div>

        {/* Budget Adherence */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 font-medium">Budget Adherence</span>
            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{hasData ? `${budgetAdherence}%` : '—'}</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div 
              className="h-full rounded-full bg-emerald-500 transition-all duration-700"
              style={{ width: `${hasData ? Math.min(100, budgetAdherence) : 0}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
