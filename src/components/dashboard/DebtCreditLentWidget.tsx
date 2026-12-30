import React from 'react';
import { Scale, ArrowUpRight, ArrowDownRight, Users } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { addMoney, roundMoney } from '../../utils/financeMath';

interface DebtCreditLentWidgetProps {
  debt?: number;
  credit?: number;
  lent?: number;
}

export const DebtCreditLentWidget: React.FC<DebtCreditLentWidgetProps> = ({
  debt = 0,
  credit = 0,
  lent = 0,
}) => {
  const totalLiabilities = addMoney(debt, credit);
  const netLiability = roundMoney(totalLiabilities - lent);
  const lentCoverage = totalLiabilities > 0 ? Math.round((lent / totalLiabilities) * 100) : 0;

  // Visual bar max scale (₱8,000 reference)
  const maxScale = 8000;
  const debtPct = Math.min(100, (debt / maxScale) * 100);
  const creditPct = Math.min(100, (credit / maxScale) * 100);
  const lentPct = Math.min(100, (lent / maxScale) * 100);

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-5 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <span>Debt, Lent & Credit Ratio</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Loans, credit-card balances, BNPL, and other liabilities are included.
          </p>
        </div>

        <div className="text-right">
          <span className="text-[11px] text-zinc-400 block font-medium">Net Position</span>
          <span className="text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100">
            Net {formatCurrency(netLiability)}
          </span>
        </div>
      </div>

      {/* 3 Metrics Cards */}
      <div className="grid grid-cols-3 gap-3">
        {/* Debt */}
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800 text-center">
          <div className="text-[11px] font-medium text-zinc-400">Debt</div>
          <div className="text-sm sm:text-base font-mono font-bold text-zinc-900 dark:text-zinc-100 mt-1">
            {formatCurrency(debt)}
          </div>
        </div>

        {/* Credit */}
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800 text-center">
          <div className="text-[11px] font-medium text-zinc-400">Credit</div>
          <div className="text-sm sm:text-base font-mono font-bold text-amber-500 dark:text-amber-400 mt-1">
            {formatCurrency(credit)}
          </div>
        </div>

        {/* Lent */}
        <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800 text-center">
          <div className="text-[11px] font-medium text-zinc-400">Lent</div>
          <div className="text-sm sm:text-base font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {formatCurrency(lent)}
          </div>
        </div>
      </div>

      {/* Lent Coverage Badge */}
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-500">Lent coverage</span>
        <span className="font-mono font-semibold text-zinc-600 dark:text-zinc-300">
          {lentCoverage}% of liabilities
        </span>
      </div>

      {/* Visual Chart / Scale */}
      <div className="space-y-3 pt-2">
        {/* Horizontal Comparative Bars */}
        <div className="space-y-2">
          {/* Debt Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-500 font-medium">Debt</span>
              <span className="font-mono text-zinc-400">{formatCurrency(debt)}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div 
                className="h-full rounded-full bg-rose-400 transition-all duration-700"
                style={{ width: `${Math.max(debt > 0 ? 3 : 0, debtPct)}%` }}
              />
            </div>
          </div>

          {/* Credit Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-500 font-medium">Credit</span>
              <span className="font-mono font-bold text-amber-500 dark:text-amber-400">{formatCurrency(credit)}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div 
                className="h-full rounded-full bg-amber-400 transition-all duration-700"
                style={{ width: `${Math.max(credit > 0 ? 3 : 0, creditPct)}%` }}
              />
            </div>
          </div>

          {/* Lent Back Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-500 font-medium">Lent back</span>
              <span className="font-mono text-zinc-400">{formatCurrency(lent)}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div 
                className="h-full rounded-full bg-emerald-400 transition-all duration-700"
                style={{ width: `${Math.max(lent > 0 ? 3 : 0, lentPct)}%` }}
              />
            </div>
          </div>
        </div>

        {/* X-Axis Scale Labels */}
        <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 pt-1 border-t border-zinc-100 dark:border-zinc-800/80">
          <span>₱0</span>
          <span>₱2k</span>
          <span>₱4k</span>
          <span>₱6k</span>
          <span>₱8k</span>
        </div>
      </div>
    </div>
  );
};
