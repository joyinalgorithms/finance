import React from 'react';
import { 
  CalendarClock, 
  AlertTriangle, 
  ArrowRight, 
  ShoppingBag, 
  Landmark, 
  CheckCircle2, 
  Clock 
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency, formatDate } from '../../utils/formatters';

interface UpcomingDuesWidgetProps {
  onNavigate: (tab: string) => void;
}

export const UpcomingDuesWidget: React.FC<UpcomingDuesWidgetProps> = ({ onNavigate }) => {
  const { upcomingDues } = useFinance();

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <span>Upcoming Due Dates & Obligations</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 font-mono font-medium">
                {upcomingDues.length} Pending
              </span>
            </h2>
            <p className="text-xs text-zinc-500">
              Never miss a deadline — synchronized from your active Loans and Buy Now Pay Later (BNPL) plans
            </p>
          </div>
        </div>

        <button
          onClick={() => onNavigate('loans')}
          className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white flex items-center gap-1 self-start sm:self-auto"
        >
          <span>Manage All Loans</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Dues Horizontal / Grid Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
        {upcomingDues.length === 0 ? (
          <div className="col-span-full py-6 text-center text-xs text-zinc-400 flex items-center justify-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>No due dates recorded yet. Add loans or BNPL plans to track upcoming obligations.</span>
          </div>
        ) : (
          upcomingDues.slice(0, 4).map(item => {
            const isImminent = item.daysLeft <= 3;
            const isThisWeek = item.daysLeft > 3 && item.daysLeft <= 7;

            return (
              <div
                key={item.id}
                onClick={() => onNavigate(item.type === 'loan' ? 'loans' : 'expenses')}
                className={`p-4 rounded-xl border transition-all cursor-pointer group flex flex-col justify-between space-y-3 ${
                  isImminent
                    ? 'border-amber-300 dark:border-amber-800/80 bg-amber-50/40 dark:bg-amber-950/20 hover:border-amber-400'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 bg-zinc-50/40 dark:bg-zinc-800/30'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="flex items-center gap-1 font-mono uppercase text-zinc-500">
                      {item.type === 'loan' ? (
                        <>
                          <Landmark className="w-3 h-3 text-sky-500" />
                          <span>Loan</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3 h-3 text-amber-500" />
                          <span>BNPL</span>
                        </>
                      )}
                    </span>

                    <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                      isImminent
                        ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                        : isThisWeek
                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                        : 'bg-zinc-200/80 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                    }`}>
                      {item.daysLeft < 0
                        ? `Overdue ${Math.abs(item.daysLeft)}d`
                        : item.daysLeft === 0
                        ? 'Due Today!'
                        : item.daysLeft === 1
                        ? 'Due Tomorrow'
                        : `In ${item.daysLeft} days`}
                    </span>
                  </div>

                  <div className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 truncate group-hover:text-zinc-700 dark:group-hover:text-zinc-300">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    Provider: {item.provider}
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-200/60 dark:border-zinc-800/60 flex items-baseline justify-between">
                  <div>
                    <span className="text-[10px] text-zinc-400 uppercase font-mono block">Due Date</span>
                    <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 font-mono">
                      {formatDate(item.dueDate)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-zinc-400 uppercase font-mono block">Amount Due</span>
                    <span className="text-sm font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
