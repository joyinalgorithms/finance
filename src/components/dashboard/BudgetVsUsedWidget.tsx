import React from 'react';
import { BarChart3 } from 'lucide-react';
import { BudgetAllocation } from '../../types/finance';
import { formatCurrency } from '../../utils/formatters';

interface BudgetVsUsedWidgetProps {
  allocations: BudgetAllocation[];
}

export const BudgetVsUsedWidget: React.FC<BudgetVsUsedWidgetProps> = ({ allocations }) => {
  // Max scale reference (₱12,000)
  const maxScale = 12000;

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-5 transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-500" />
            <span>Budget vs Used</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            How much each wallet has allocated versus already used
          </p>
        </div>

        {allocations.length > 0 && (
          <div className="flex items-center gap-4 text-xs font-medium">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" />
              <span className="text-zinc-600 dark:text-zinc-400">Budget</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
              <span className="text-zinc-600 dark:text-zinc-400">Used</span>
            </div>
          </div>
        )}
      </div>

      {/* Grouped Comparison Bars */}
      {allocations.length === 0 ? (
        <p className="py-8 text-center text-xs text-zinc-500">Create an income plan to compare your budget with spending.</p>
      ) : (
      <div className="space-y-4 pt-1">
        {allocations.map((alloc) => {
          const budgetPct = Math.min(100, (alloc.targetAmount / maxScale) * 100);
          const usedPct = Math.min(100, (alloc.spentAmount / maxScale) * 100);

          return (
            <div key={alloc.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {alloc.name}
                </span>
                <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500 shrink-0">
                  <span className="text-sky-500 font-bold">{formatCurrency(alloc.targetAmount)}</span>
                  <span>/</span>
                  <span className="text-amber-500 font-bold">{formatCurrency(alloc.spentAmount)}</span>
                </div>
              </div>

              {/* Dual Bar Track */}
              <div className="space-y-1 bg-zinc-50 dark:bg-zinc-800/40 p-2 rounded-xl">
                {/* Budget Bar */}
                <div className="w-full h-2 rounded-full bg-zinc-200/60 dark:bg-zinc-700/60 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all duration-700"
                    style={{ width: `${Math.max(3, budgetPct)}%` }}
                  />
                </div>
                {/* Used Bar */}
                <div className="w-full h-2 rounded-full bg-zinc-200/60 dark:bg-zinc-700/60 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-700"
                    style={{ width: `${Math.max(alloc.spentAmount > 0 ? 3 : 0, usedPct)}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}

        {/* X-Axis Scale Indicator (₱0, ₱3k, ₱6k, ₱9k, ₱12k) */}
        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
          <span>₱0</span>
          <span>₱3k</span>
          <span>₱6k</span>
          <span>₱9k</span>
          <span>₱12k</span>
        </div>
      </div>
      )}
    </div>
  );
};
