import React, { useMemo } from 'react';
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Wallet, 
  TrendingUp, 
  PiggyBank, 
  ShieldCheck, 
  Plus, 
  ChevronRight, 
  CreditCard,
  Building2,
  Calendar,
  PieChart,
  BarChart3,
  Flame,
  ArrowRight
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { 
  BalanceTrendChart, 
  AllocationBreakdownChart, 
  AnnualHistoricalChart,
  CategorySpendingDonut,
  CashVsCreditBarometer,
  DailySpendingVelocity,
  MonthlyOverviewGroupedChart,
  SavingsGrowthChart
} from './Charts';
import { UpcomingDuesWidget } from './UpcomingDuesWidget';
import { FinancialScoreWidget } from './FinancialScoreWidget';
import { EmergencyFundWidget } from './EmergencyFundWidget';
import { SpendingInsightsWidget } from './SpendingInsightsWidget';
import { DebtCreditLentWidget } from './DebtCreditLentWidget';
import { DuePaymentReminderWidget } from './DuePaymentReminderWidget';
import { RemainingBudgetsWidget } from './RemainingBudgetsWidget';
import { BudgetVsUsedWidget } from './BudgetVsUsedWidget';
import { BankLogo } from '../common/BankLogos';
import { BudgetAllocation } from '../../types/finance';
import { addMoney, roundMoney } from '../../utils/financeMath';

interface DashboardViewProps {
  onNavigate: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate }) => {
  const {
    fundSources,
    currentIncomePlan,
    incomePlans,
    expenses,
    totalNetWorth,
    totalPeriodIncome,
    totalPeriodExpenses,
    totalPeriodSaved,
    totalPeriodRemaining,
    savingsRate,
    setIsAddExpenseOpen,
    currentPeriodKey,
    setCurrentPeriodKey,
    setPendingExpensePrefill,
    desiredEmergencyFundTarget,
    setDesiredEmergencyFundTarget,
    emergencyFundSourceId,
    creditLiabilities,
    debtLiabilities,
    lentAmount,
    totalOutstandingLoans,
    totalBNPLUsed,
    totalCreditCardBalance,
    upcomingDues,
  } = useFinance();

  // Current period expenses only
  const currentPeriodExpenses = useMemo(() => {
    return expenses.filter(e => e.date.startsWith(currentPeriodKey));
  }, [expenses, currentPeriodKey]);
  const currentPeriodSpendingExpenses = useMemo(
    () => currentPeriodExpenses.filter(expense => expense.category !== 'Savings & Investments'),
    [currentPeriodExpenses],
  );

  // Emergency Fund calculation based on emergency fund source (MariBank)
  const assetFundSources = fundSources.filter(source => source.type !== 'credit_card');
  const emergencySource = assetFundSources.find(source => source.id === emergencyFundSourceId)
    || assetFundSources.find(
      source => source.id === 'maribank' || source.name.toLowerCase().includes('emergency'),
    );

  const emergencyBalance = emergencySource ? emergencySource.balance : 0;
  const avgMonthlyExpenses = useMemo(() => {
    const [year, month] = currentPeriodKey.split('-').map(Number);
    let sixMonthTotal = 0;
    for (let offset = 0; offset < 6; offset += 1) {
      const period = new Date(year, month - 1 - offset, 1);
      const monthKey = `${period.getFullYear()}-${String(period.getMonth() + 1).padStart(2, '0')}`;
      const monthExpenses = expenses
        .filter(expense => expense.date.startsWith(monthKey) && expense.category !== 'Savings & Investments')
        .reduce((sum, expense) => addMoney(sum, expense.amount), 0);
      sixMonthTotal = addMoney(sixMonthTotal, monthExpenses);
    }
    return roundMoney(sixMonthTotal / 6);
  }, [expenses, currentPeriodKey]);
  const appTarget = roundMoney(avgMonthlyExpenses * 6);
  const monthsCoverage = avgMonthlyExpenses > 0
    ? parseFloat((emergencyBalance / avgMonthlyExpenses).toFixed(1))
    : 0;

  // Spending rate percentage
  const spendingRatePct = totalPeriodIncome > 0
    ? Math.round((totalPeriodExpenses / totalPeriodIncome) * 100)
    : 0;

  const budgetTotals = currentIncomePlan.allocations.reduce(
    (totals, allocation) => ({
      target: addMoney(totals.target, allocation.targetAmount),
      overage: addMoney(
        totals.overage,
        Math.max(0, roundMoney(allocation.spentAmount - allocation.targetAmount)),
      ),
    }),
    { target: 0, overage: 0 },
  );
  const budgetAdherence = budgetTotals.target > 0
    ? Math.max(0, Math.min(100, Math.round((1 - budgetTotals.overage / budgetTotals.target) * 100)))
    : 0;

  // Financial Score calculation (0-100): budget adherence (40), savings rate (30), emergency coverage (30).
  const financialScore = useMemo(() => {
    if (totalPeriodIncome === 0 && totalPeriodExpenses === 0 && totalPeriodSaved === 0) return 0;
    const adherenceScore = (budgetAdherence / 100) * 40;
    const savingsScore = Math.max(0, Math.min(30, (savingsRate / 20) * 30));
    const coverageScore = Math.max(0, Math.min(30, (monthsCoverage / 6) * 30));
    return Math.max(0, Math.min(100, Math.round(adherenceScore + savingsScore + coverageScore)));
  }, [budgetAdherence, totalPeriodExpenses, totalPeriodIncome, totalPeriodSaved, savingsRate, monthsCoverage]);

  // Handler for quick log from remaining budgets widget
  const handleAddExpenseFromAllocation = (alloc: BudgetAllocation) => {
    setPendingExpensePrefill({
      allocationId: alloc.id,
      allocationName: alloc.name,
      fundSourceId: alloc.assignedFundSourceId || 'maya',
    });
    setIsAddExpenseOpen(true);
  };

  // Top 5 highest expenses in current period
  const topExpenses = useMemo(() => {
    return [...currentPeriodExpenses].sort((a, b) => b.amount - a.amount).slice(0, 5);
  }, [currentPeriodExpenses]);

  // Recent 6 transactions
  const recentExpenses = useMemo(() => {
    return [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  }, [expenses]);

  return (
    <div className="space-y-8 pb-16">
      {/* Top Header Banner & Period Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              Financial Dashboard
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            {/* Period Switcher Dropdown */}
            <select
              value={currentPeriodKey}
              onChange={(e) => setCurrentPeriodKey(e.target.value)}
              className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 border-none rounded px-2 py-0.5 cursor-pointer focus:ring-1 focus:ring-zinc-400"
            >
              {incomePlans.map((p) => (
                <option key={p.periodKey} value={p.periodKey}>
                  {p.periodLabel}
                </option>
              ))}
              {incomePlans.length === 0 && (
                <option value={currentPeriodKey}>{currentIncomePlan.periodLabel}</option>
              )}
            </select>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Overview & Real-Time Analytics
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate('planning')}
            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded-lg transition-colors"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Budget Plan</span>
          </button>
          <button
            onClick={() => {
              setPendingExpensePrefill(null);
              setIsAddExpenseOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-1.5 text-xs font-medium text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards Matching User's Exact Specification */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Take-home Income */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Take-home Income</span>
            <TrendingUp className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
            {formatCurrency(totalPeriodIncome)}
          </div>
          <div className="text-xs text-zinc-500">
            Income plans in selected period
          </div>
        </div>

        {/* Total Spent */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Total Spent</span>
            <ArrowDownRight className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
            {formatCurrency(totalPeriodExpenses)}
          </div>
          <div className="text-xs text-zinc-500">
            {spendingRatePct}% of income
          </div>
        </div>

        {/* Total Saved */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Total Saved</span>
            <PiggyBank className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
            {formatCurrency(totalPeriodSaved)}
          </div>
          <div className="text-xs text-zinc-500">
            {savingsRate}% savings rate
          </div>
        </div>

        {/* Remaining */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Remaining</span>
            <Wallet className="w-4 h-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
            {formatCurrency(totalPeriodRemaining)}
          </div>
          <div className="text-xs text-zinc-500">
            Income left after spending and savings
          </div>
        </div>
      </div>

      {/* Row 1 of Core Analytics: Financial Score (Left) & Emergency Fund (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <FinancialScoreWidget
            score={financialScore}
            hasData={totalPeriodIncome > 0 || totalPeriodExpenses > 0 || totalPeriodSaved > 0}
            savingsRate={savingsRate}
            spendingRate={spendingRatePct}
            budgetAdherence={budgetAdherence}
          />
        </div>

        <div className="lg:col-span-7">
          <EmergencyFundWidget
            currentBalance={emergencyBalance}
            avgMonthlyExpenses={avgMonthlyExpenses}
            monthsCoverage={monthsCoverage}
            appTarget={appTarget}
            desiredTarget={desiredEmergencyFundTarget}
            onUpdateDesiredTarget={setDesiredEmergencyFundTarget}
          />
        </div>
      </div>

      {/* Row 2: Spending Insights & Debt, Lent, Credit Ratio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <SpendingInsightsWidget
            expenses={currentPeriodSpendingExpenses}
          />
        </div>

        <div className="lg:col-span-6">
          <DebtCreditLentWidget
            debt={addMoney(debtLiabilities, totalOutstandingLoans)}
            credit={addMoney(creditLiabilities, totalBNPLUsed, totalCreditCardBalance)}
            lent={lentAmount}
          />
        </div>
      </div>

      {/* Row 3: Due Payment Reminder & Upcoming Obligations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6">
          <DuePaymentReminderWidget
            dues={upcomingDues}
            onNavigate={onNavigate}
          />
        </div>

        <div className="lg:col-span-6">
          <UpcomingDuesWidget onNavigate={onNavigate} />
        </div>
      </div>

      {/* Row 4: Remaining Budgets (Interactive & Animated) & Budget vs Used Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <RemainingBudgetsWidget
            allocations={currentIncomePlan.allocations}
            onAddExpenseFromAllocation={handleAddExpenseFromAllocation}
            onNavigate={onNavigate}
          />
        </div>

        <div className="lg:col-span-5">
          <BudgetVsUsedWidget allocations={currentIncomePlan.allocations} />
        </div>
      </div>

      {/* Row 5: Monthly Overview Chart (Income vs Expenses vs Saved) & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-sky-500" />
                <span>Monthly Overview</span>
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Income vs expenses vs savings from your latest income plans
              </p>
            </div>
          </div>

          <MonthlyOverviewGroupedChart
            incomePlans={incomePlans}
            expenses={expenses}
          />
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <PieChart className="w-4 h-4 text-emerald-500" />
                <span>Category Breakdown</span>
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Where your money went in the current period
              </p>
            </div>
          </div>

          <CategorySpendingDonut expenses={currentPeriodExpenses} />
        </div>
      </div>

      {/* Row 6: Savings Growth & Annual Allocation Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" />
                <span>Savings Growth</span>
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Cumulative savings based on your recent income plans
              </p>
            </div>
          </div>

          <SavingsGrowthChart incomePlans={incomePlans} expenses={expenses} />
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                Annual Allocation Proportions
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Monthly budget distribution in light luminous palette
              </p>
            </div>
          </div>

          <AnnualHistoricalChart incomePlans={incomePlans} />
        </div>
      </div>

      {/* Connected Cards & Wallets Quick Strip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Connected Cards & Wallets
          </h2>
          <button
            onClick={() => onNavigate('accounts')}
            className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200 flex items-center gap-1"
          >
            <span>View Physical Card Layouts</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {fundSources.length === 0 ? (
          <p className="text-xs text-zinc-500">No fund sources added yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {fundSources.slice(0, 6).map((source) => (
              <div
                key={source.id}
                onClick={() => onNavigate('accounts')}
                className="p-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 bg-white dark:bg-zinc-900 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-2">
                  <BankLogo id={source.id} name={source.name} size="sm" />
                  <span className="text-[10px] text-zinc-400 uppercase font-mono">
                    {source.accountNumber || (source.type === 'credit_card' ? 'Credit Card' : source.type)}
                  </span>
                </div>
                <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate group-hover:text-zinc-600 dark:group-hover:text-zinc-300">
                  {source.name}
                </div>
                <div className="text-sm font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
                  {source.type === 'credit_card' ? 'Owed ' : ''}
                  {formatCurrency(source.balance)}
                </div>
                {source.type === 'credit_card' && (
                  <div className="text-[10px] text-zinc-500">
                    {formatCurrency(Math.max(0, (source.creditLimit || 0) - source.balance))} available
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Transactions Ledger */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Recent Transactions Ledger
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              Latest expenses deducted from your connected fund sources
            </p>
          </div>
          <button
            onClick={() => onNavigate('expenses')}
            className="text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white flex items-center gap-1"
          >
            <span>View Full Ledger</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {recentExpenses.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-500">
              No expenses recorded yet. Click "Add Expense" to start tracking.
            </div>
          ) : (
            recentExpenses.map((expense) => (
              <div
                key={expense.id}
                className="py-3 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/40 px-2 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <BankLogo id={expense.fundSourceId} name={expense.fundSourceName} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {expense.itemName}
                      </span>
                      {expense.paymentMethod === 'credit' && (
                        <span className="text-[10px] font-mono uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 px-1.5 py-0.5 rounded">
                          Credit
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-500 mt-0.5">
                      <span>{formatDate(expense.date)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{expense.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-zinc-700 dark:text-zinc-300 font-medium">
                        {expense.fundSourceName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="text-sky-600 dark:text-sky-400">
                        {expense.allocationName}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-sm font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                    -{formatCurrency(expense.amount)}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
