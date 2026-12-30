import React, { useMemo } from 'react';
import { Expense } from '../../types/finance';
import { formatCurrency } from '../../utils/formatters';
import { addMoney } from '../../utils/financeMath';

interface SpendingInsightsWidgetProps {
  expenses: Expense[];
}

export const SpendingInsightsWidget: React.FC<SpendingInsightsWidgetProps> = ({ expenses }) => {
  // Compute insights dynamically from actual period expenses
  const insights = useMemo(() => {
    if (expenses.length === 0) {
      return {
        biggestCategory: { name: 'None', amount: 0, percentage: 0 },
        biggestExpense: { name: 'None', amount: 0 },
        highestDay: { dayName: 'None', amount: 0 },
      };
    }

    const totalPeriodSpent = expenses.reduce((sum, e) => addMoney(sum, e.amount), 0);

    // 1. Biggest category
    const catMap = new Map<string, number>();
    expenses.forEach((e) => {
      // Clean display name (e.g., 'Health & Wellness' -> 'Health')
      const catName = e.category === 'Health & Wellness' ? 'Health' : e.category;
      catMap.set(catName, addMoney(catMap.get(catName) || 0, e.amount));
    });

    let topCatName = 'Health';
    let topCatAmount = 0;
    catMap.forEach((amt, name) => {
      if (amt > topCatAmount) {
        topCatAmount = amt;
        topCatName = name;
      }
    });

    const catPct = totalPeriodSpent > 0 ? Math.round((topCatAmount / totalPeriodSpent) * 100) : 100;

    // 2. Biggest single expense
    const sortedExpenses = [...expenses].sort((a, b) => b.amount - a.amount);
    const topExpense = sortedExpenses[0];

    // 3. Highest spending day of the week
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayMap = new Map<string, number>();
    expenses.forEach((e) => {
      const d = new Date(e.date + 'T12:00:00Z');
      const dayName = days[d.getUTCDay()];
      dayMap.set(dayName, addMoney(dayMap.get(dayName) || 0, e.amount));
    });

    let topDayName = 'Wednesday';
    let topDayAmount = 0;
    dayMap.forEach((amt, day) => {
      if (amt > topDayAmount) {
        topDayAmount = amt;
        topDayName = day;
      }
    });

    return {
      biggestCategory: { name: topCatName, amount: topCatAmount, percentage: catPct },
      biggestExpense: { name: topExpense?.itemName || 'None', amount: topExpense?.amount || 0 },
      highestDay: { dayName: topDayName, amount: topDayAmount },
    };
  }, [expenses]);

  if (expenses.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4 transition-all">
        <div>
          <h3 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Spending Insights
          </h3>
          <p className="text-xs text-zinc-500 mt-0.5">
            Generated from your actual expenses in this period
          </p>
        </div>
        <p className="text-xs text-zinc-500">Record expenses to see your spending insights.</p>
      </div>
    );
  }

  return (
    <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4 transition-all">
      <div>
        <h3 className="text-base font-bold tracking-tight text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <span>Spending Insights</span>
        </h3>
        <p className="text-xs text-zinc-500 mt-0.5">
          Generated from your actual expenses in this period
        </p>
      </div>

      <div className="space-y-3 pt-1">
        {/* Category Insight */}
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800 flex items-start gap-3">
          <span className="text-lg select-none">🏷️</span>
          <div className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
            <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{insights.biggestCategory.name}</strong> is your biggest category at{' '}
            <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">{formatCurrency(insights.biggestCategory.amount)}</span> ({insights.biggestCategory.percentage}% of spending).
          </div>
        </div>

        {/* Highest Single Outflow Insight */}
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800 flex items-start gap-3">
          <span className="text-lg select-none">🛍️</span>
          <div className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
            <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{insights.biggestExpense.name}</strong> is your biggest expense this period at{' '}
            <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">{formatCurrency(insights.biggestExpense.amount)}</span>.
          </div>
        </div>

        {/* Highest Day Insight */}
        <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-100 dark:border-zinc-800 flex items-start gap-3">
          <span className="text-lg select-none">📅</span>
          <div className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
            <strong className="text-zinc-900 dark:text-zinc-100 font-semibold">{insights.highestDay.dayName}</strong> is your highest spending day at{' '}
            <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">{formatCurrency(insights.highestDay.amount)}</span>.
          </div>
        </div>
      </div>
    </div>
  );
};
