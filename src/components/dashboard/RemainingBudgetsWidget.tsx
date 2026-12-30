import React, { useState } from 'react';
import { Layers, Plus, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { BudgetAllocation } from '../../types/finance';
import { formatCurrency } from '../../utils/formatters';
import { BankLogo } from '../common/BankLogos';
import { addMoney, roundMoney } from '../../utils/financeMath';

interface RemainingBudgetsWidgetProps {
  allocations: BudgetAllocation[];
  onAddExpenseFromAllocation?: (alloc: BudgetAllocation) => void;
  onNavigate?: (tab: string) => void;
}

export const RemainingBudgetsWidget: React.FC<RemainingBudgetsWidgetProps> = ({
  allocations,
  onAddExpenseFromAllocation,
  onNavigate,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const totalAllocated = allocations.reduce((sum, a) => addMoney(sum, a.targetAmount), 0);
  const totalSpent = allocations.reduce((sum, a) => addMoney(sum, a.spentAmount), 0);
  const totalRemaining = Math.max(0, roundMoney(totalAllocated - totalSpent));
  const overallRemainingPct = totalAllocated > 0 ? Math.round((totalRemaining / totalAllocated) * 100) : 0;

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-5 transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-500" />
            <span>Remaining Budgets</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Real-time remaining balances across all allocated envelopes
          </p>
        </div>

        <div className="text-right">
          <span className="text-[11px] text-zinc-400 block font-medium">Total Left to Spend</span>
          <div className="flex items-baseline gap-1.5 justify-end">
            <span className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {formatCurrency(totalRemaining)}
            </span>
            <span className="text-xs text-zinc-400 font-mono">
              ({overallRemainingPct}% left)
            </span>
          </div>
        </div>
      </div>

      {/* Allocation Envelopes List with Hover Animations */}
      <div className="space-y-3.5">
        {allocations.map((alloc) => {
          const remaining = Math.max(0, roundMoney(alloc.targetAmount - alloc.spentAmount));
          const percentUsed = alloc.targetAmount > 0 
            ? Math.min(100, Math.round((alloc.spentAmount / alloc.targetAmount) * 100))
            : 0;
          const percentLeft = 100 - percentUsed;
          const isOverbudget = alloc.spentAmount > alloc.targetAmount;
          const isHovered = hoveredId === alloc.id;

          return (
            <div
              key={alloc.id}
              onMouseEnter={() => setHoveredId(alloc.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={`p-4 rounded-xl border transition-all duration-200 ${
                isHovered
                  ? 'border-zinc-400 dark:border-zinc-600 bg-zinc-50/80 dark:bg-zinc-800/60 shadow-xs scale-[1.01]'
                  : 'border-zinc-100 dark:border-zinc-800/80 bg-white dark:bg-zinc-900'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {alloc.assignedFundSourceId && (
                    <BankLogo
                      id={alloc.assignedFundSourceId}
                      name={alloc.assignedFundSourceName || 'Bank'}
                      size="sm"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                        {alloc.name}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-medium">
                        {alloc.percentage}%
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400 mt-0.5 truncate">
                      Assigned to {alloc.assignedFundSourceName || 'Default Wallet'}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-mono font-bold text-zinc-900 dark:text-zinc-100">
                    {formatCurrency(remaining)} <span className="text-[10px] text-zinc-400 font-normal">left</span>
                  </div>
                  <div className="text-[10px] font-mono text-zinc-400 mt-0.5">
                    {formatCurrency(alloc.spentAmount)} spent of {formatCurrency(alloc.targetAmount)}
                  </div>
                </div>
              </div>

              {/* Dynamic Animated Progress Track */}
              <div className="space-y-1.5">
                <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden relative">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${
                      isOverbudget
                        ? 'bg-rose-500'
                        : percentUsed > 80
                        ? 'bg-amber-400'
                        : 'bg-gradient-to-r from-sky-400 to-emerald-400'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(3, percentUsed))}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono">
                  <span>{percentUsed}% consumed</span>
                  <span className={percentLeft > 20 ? 'text-emerald-500 dark:text-emerald-400 font-medium' : 'text-amber-500'}>
                    {percentLeft}% available
                  </span>
                </div>
              </div>

              {/* Action Button on Hover */}
              {isHovered && onAddExpenseFromAllocation && (
                <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
                  <button
                    onClick={() => onAddExpenseFromAllocation(alloc)}
                    className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-white bg-zinc-900 dark:bg-white dark:text-zinc-900 rounded-lg hover:opacity-90 transition-opacity"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Log Expense to this Envelope</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {onNavigate && (
        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between">
          <span className="text-xs text-zinc-500">Need to adjust percentages?</span>
          <button
            onClick={() => onNavigate('planning')}
            className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:text-zinc-600 dark:hover:text-zinc-300 flex items-center gap-1"
          >
            <span>Edit Allocation Plan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
