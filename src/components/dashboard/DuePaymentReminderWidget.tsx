import React, { useState } from 'react';
import { Calendar, CheckCircle2, ChevronRight, Clock, AlertCircle } from 'lucide-react';
import { UpcomingDueItem } from '../../types/finance';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { addMoney } from '../../utils/financeMath';

interface DuePaymentReminderWidgetProps {
  dues?: UpcomingDueItem[];
  onNavigate?: (tab: string) => void;
}

export const DuePaymentReminderWidget: React.FC<DuePaymentReminderWidgetProps> = ({
  dues = [],
  onNavigate,
}) => {
  // Filter for next 14 days
  const next14DaysDues = dues.filter((d) => !d.isPaid && d.daysLeft <= 14);
  const totalDueNext14d = next14DaysDues.reduce((sum, d) => addMoney(sum, d.amount), 0);

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <span>Due Payment Reminder</span>
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Overdue and upcoming loan and BNPL installments
          </p>
        </div>

        <div className="text-right">
          <span className="text-[11px] text-zinc-400 block font-medium">Overdue + 14 Days</span>
          <span className="text-sm font-mono font-bold text-zinc-900 dark:text-zinc-100">
            14d {formatCurrency(totalDueNext14d)}
          </span>
        </div>
      </div>

      {next14DaysDues.length === 0 ? (
        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800 flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="text-xs text-zinc-600 dark:text-zinc-300">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100 block">
              {dues.length === 0 ? 'No due dates recorded yet.' : 'No due payments found.'}
            </span>
            <span>
              {dues.length === 0
                ? 'Add loans or BNPL purchases to track upcoming payments.'
                : 'No overdue or upcoming payments within the next 14 days.'}
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {next14DaysDues.map((item) => (
            <div
              key={item.id}
              className="p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors"
            >
              <div className="min-w-0">
                <div className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                  {item.title}
                </div>
                <div className="text-[11px] text-zinc-500 mt-0.5">
                  Due {formatDate(item.dueDate)} · {item.provider}
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                  {formatCurrency(item.amount)}
                </div>
                <span className={`text-[10px] font-semibold ${item.daysLeft < 0 ? 'text-rose-500' : 'text-amber-500'}`}>
                  {item.daysLeft < 0
                    ? `overdue by ${Math.abs(item.daysLeft)} days`
                    : item.daysLeft === 0
                    ? 'due today'
                    : `in ${item.daysLeft} days`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {onNavigate && (
        <div className="pt-2 flex justify-end">
          <button
            onClick={() => onNavigate('loans')}
            className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 flex items-center gap-1 font-medium"
          >
            <span>Manage Loans & BNPL Accounts</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
