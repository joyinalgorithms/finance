import React, { useState, useEffect } from 'react';
import { 
  Percent, 
  DollarSign, 
  Plus, 
  Trash2, 
  Sparkles, 
  Save, 
  Check, 
  AlertCircle, 
  ArrowRight,
  RotateCcw,
  Calendar,
  Building2,
  ArrowDownToLine,
  CheckCircle2,
  Layers,
  ShieldCheck,
  Lock,
  Edit2
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { BudgetAllocation, IncomePlan, FundSource } from '../../types/finance';
import { DEFAULT_ALLOCATION_TEMPLATES } from '../../data/mockData';
import { formatCurrency, formatMonth } from '../../utils/formatters';
import { AnnualHistoricalChart } from '../dashboard/Charts';
import { BankLogo } from '../common/BankLogos';

export const IncomePlanningView: React.FC = () => {
  const {
    currentIncomePlan,
    saveIncomePlan,
    incomePlans,
    currentPeriodKey,
    setCurrentPeriodKey,
    fundSources,
    updateFundSourceBalance,
  } = useFinance();

  const [salaryStr, setSalaryStr] = useState(String(currentIncomePlan.salary));
  const [additionalStr, setAdditionalStr] = useState(String(currentIncomePlan.additionalIncome || 0));
  const [allocations, setAllocations] = useState<BudgetAllocation[]>(currentIncomePlan.allocations);
  const [hasSaved, setHasSaved] = useState(false);
  const [activeTemplateIdx, setActiveTemplateIdx] = useState<number | null>(null);

  // Deposit confirmation modal
  const [showDepositSuccess, setShowDepositSuccess] = useState(false);
  const [depositSummary, setDepositSummary] = useState<{
    sourceName: string;
    sourceId: string;
    oldBalance: number;
    depositAmount: number;
    newBalance: number;
  }[]>([]);

  // Sync when active plan changes
  useEffect(() => {
    setSalaryStr(String(currentIncomePlan.salary));
    setAdditionalStr(String(currentIncomePlan.additionalIncome || 0));
    setAllocations(currentIncomePlan.allocations);
    setHasSaved(false);
  }, [currentIncomePlan]);

  const totalIncome = (parseFloat(salaryStr) || 0) + (parseFloat(additionalStr) || 0);

  // Bi-directional computation helpers
  const handlePercentageChange = (id: string, newPctStr: string) => {
    const pct = parseFloat(newPctStr) || 0;
    setAllocations(prev =>
      prev.map(item => {
        if (item.id === id) {
          const computedAmount = Math.round((pct / 100) * totalIncome);
          return {
            ...item,
            percentage: pct,
            targetAmount: computedAmount,
          };
        }
        return item;
      })
    );
    setHasSaved(false);
  };

  const handleAmountChange = (id: string, newAmtStr: string) => {
    const amt = parseFloat(newAmtStr) || 0;
    setAllocations(prev =>
      prev.map(item => {
        if (item.id === id) {
          const computedPct = totalIncome > 0 ? parseFloat(((amt / totalIncome) * 100).toFixed(1)) : 0;
          return {
            ...item,
            percentage: computedPct,
            targetAmount: amt,
          };
        }
        return item;
      })
    );
    setHasSaved(false);
  };

  const handleAssignFundSource = (allocId: string, sourceId: string) => {
    const selectedSource = fundSources.find(f => f.id === sourceId);
    setAllocations(prev =>
      prev.map(item => {
        if (item.id === allocId) {
          return {
            ...item,
            assignedFundSourceId: sourceId,
            assignedFundSourceName: selectedSource?.name,
            rolloverAmount: selectedSource?.balance || 0,
          };
        }
        return item;
      })
    );
    setHasSaved(false);
  };

  // Quick action: Fill remaining percentage / amount
  const handleFillRemaining = (targetId: string) => {
    const otherPercentages = allocations
      .filter(a => a.id !== targetId)
      .reduce((sum, a) => sum + (a.percentage || 0), 0);
    
    const remainingPct = Math.max(0, parseFloat((100 - otherPercentages).toFixed(1)));
    const remainingAmt = Math.round((remainingPct / 100) * totalIncome);

    setAllocations(prev =>
      prev.map(item => {
        if (item.id === targetId) {
          return {
            ...item,
            percentage: remainingPct,
            targetAmount: remainingAmt,
          };
        }
        return item;
      })
    );
    setHasSaved(false);
  };

  const handleAddEnvelope = () => {
    const otherPercentages = allocations.reduce((sum, a) => sum + (a.percentage || 0), 0);
    const suggestedPct = Math.max(0, 100 - otherPercentages);
    const suggestedAmt = Math.round((suggestedPct / 100) * totalIncome);

    const colors = ['#FB923C', '#38BDF8', '#A78BFA', '#4ADE80', '#FACC15', '#FB7185'];
    const defaultSource = fundSources[allocations.length % fundSources.length];

    const newAlloc: BudgetAllocation = {
      id: `alloc_${Date.now()}`,
      name: 'Custom Allocation Envelope',
      percentage: suggestedPct,
      targetAmount: suggestedAmt,
      spentAmount: 0,
      color: colors[allocations.length % colors.length],
      description: 'Dedicated financial bucket',
      assignedFundSourceId: defaultSource?.id,
      assignedFundSourceName: defaultSource?.name,
      rolloverAmount: defaultSource?.balance || 0,
    };
    setAllocations(prev => [...prev, newAlloc]);
    setHasSaved(false);
  };

  const handleRemoveEnvelope = (id: string) => {
    if (allocations.length <= 1) return;
    setAllocations(prev => prev.filter(a => a.id !== id));
    setHasSaved(false);
  };

  const handleApplyTemplate = (template: typeof DEFAULT_ALLOCATION_TEMPLATES[0], index: number) => {
    setActiveTemplateIdx(index);
    const updated: BudgetAllocation[] = template.allocations.map((t, idx) => {
      const assignedSource = fundSources[idx % fundSources.length];
      return {
        id: `alloc_tpl_${idx}_${Date.now()}`,
        name: t.name,
        percentage: t.percentage,
        targetAmount: Math.round((t.percentage / 100) * totalIncome),
        spentAmount: 0,
        color: t.color,
        description: template.description,
        assignedFundSourceId: assignedSource?.id,
        assignedFundSourceName: assignedSource?.name,
        rolloverAmount: assignedSource?.balance || 0,
      };
    });
    setAllocations(updated);
    setHasSaved(false);
  };

  const totalPercentage = parseFloat(
    allocations.reduce((sum, a) => sum + (a.percentage || 0), 0).toFixed(1)
  );
  const totalAllocatedAmount = allocations.reduce((sum, a) => sum + (a.targetAmount || 0), 0);
  const unallocatedPercentage = parseFloat((100 - totalPercentage).toFixed(1));
  const unallocatedAmount = totalIncome - totalAllocatedAmount;

  // Save Plan Only
  const handleSavePlan = () => {
    const updatedPlan: IncomePlan = {
      ...currentIncomePlan,
      salary: parseFloat(salaryStr) || 0,
      additionalIncome: parseFloat(additionalStr) || 0,
      totalIncome,
      allocations,
      updatedAt: new Date().toISOString(),
    };
    saveIncomePlan(updatedPlan);
    setHasSaved(true);
    setTimeout(() => setHasSaved(false), 2500);
  };

  // Save Plan AND Deposit New Income into each assigned Fund Source (Adding onto existing rollover money!)
  const handleDepositToFundSources = () => {
    // 1. First save the plan
    handleSavePlan();

    // 2. Compute deposits per fund source
    const summaryList: typeof depositSummary = [];

    allocations.forEach(alloc => {
      if (!alloc.assignedFundSourceId) return;
      const targetSource = fundSources.find(f => f.id === alloc.assignedFundSourceId);
      if (targetSource && alloc.targetAmount > 0) {
        const oldBal = targetSource.balance;
        const newBal = oldBal + alloc.targetAmount;

        // Update fund source balance in state & storage
        updateFundSourceBalance(targetSource.id, newBal);

        summaryList.push({
          sourceName: targetSource.name,
          sourceId: targetSource.id,
          oldBalance: oldBal,
          depositAmount: alloc.targetAmount,
          newBalance: newBal,
        });
      }
    });

    setDepositSummary(summaryList);
    setShowDepositSuccess(true);
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
            Budget Allocation & Destination Mapping
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Income Planning & Account Allocation
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Assign each budget envelope to a specific bank or e-wallet. Unspent balances from prior periods automatically roll over and combine with new salary inflows.
          </p>
        </div>

        {/* Period Selector */}
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-zinc-400" />
          <select
            value={currentPeriodKey}
            onChange={e => setCurrentPeriodKey(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
          >
            {incomePlans.map(p => (
              <option key={p.periodKey} value={p.periodKey}>
                {p.periodLabel}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Security & Data Integrity Shield Banner */}
      <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="text-xs space-y-1">
          <div className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <span>Data Integrity Protection Active: Safe Plan Editing</span>
            <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-400 font-semibold">
              Permanent Retention
            </span>
          </div>
          <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed">
            Income plans cannot be permanently deleted. This safeguard prevents orphaning your recorded expenses and preserves wallet audit trails. 
            If you made a mistake or want to adjust figures, you can freely <strong>edit salary values, percentages, and destination wallets anytime</strong>. All expense linkages remain 100% intact.
          </p>
        </div>
      </div>

      {/* Salary & Income Input Card */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
              Period Salary (₱)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-zinc-400">
                ₱
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={salaryStr}
                onChange={e => {
                  const val = e.target.value.replace(/[^0-9.]/g, '');
                  setSalaryStr(val);
                  setHasSaved(false);
                }}
                className="w-full pl-7 pr-3 py-2 text-sm font-mono tabular-nums bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">
              Additional Income / Bonus (₱)
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-zinc-400">
                ₱
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={additionalStr}
                onChange={e => {
                  const val = e.target.value.replace(/[^0-9.]/g, '');
                  setAdditionalStr(val);
                  setHasSaved(false);
                }}
                className="w-full pl-7 pr-3 py-2 text-sm font-mono tabular-nums bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
              />
            </div>
          </div>

          <div className="p-3 bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200/80 dark:border-zinc-800 flex flex-col justify-center">
            <span className="text-xs text-zinc-500 font-medium">Total New Period Inflow</span>
            <span className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
              {formatCurrency(totalIncome)}
            </span>
          </div>
        </div>

        {/* Quick Presets */}
        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
            Quick Template Presets
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {DEFAULT_ALLOCATION_TEMPLATES.map((tpl, i) => (
              <button
                key={tpl.name}
                type="button"
                onClick={() => handleApplyTemplate(tpl, i)}
                className={`p-3 text-left rounded-xl border transition-all ${
                  activeTemplateIdx === i
                    ? 'border-zinc-900 dark:border-white bg-zinc-50 dark:bg-zinc-800 shadow-xs'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 bg-white dark:bg-zinc-900'
                }`}
              >
                <div className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                  {tpl.name}
                </div>
                <div className="text-[11px] text-zinc-500 line-clamp-2 mt-1">
                  {tpl.description}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Allocation Envelopes with Direct Fund Source Routing */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
              Salary Budget Allocation & Bank Envelopes
            </h2>
            <p className="text-xs text-zinc-500">
              Choose which bank/wallet houses each allocation. See live rollover balances plus new influx.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddEnvelope}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 rounded-lg transition-colors self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Allocation Bucket</span>
          </button>
        </div>

        {/* Allocation Cards List */}
        <div className="space-y-4">
          {allocations.map((alloc) => {
            const currentAssignedSource = fundSources.find(f => f.id === alloc.assignedFundSourceId) || fundSources[0];
            const currentAccountBalance = currentAssignedSource?.balance || 0;
            const projectedNewBalance = currentAccountBalance + (alloc.targetAmount || 0);

            return (
              <div
                key={alloc.id}
                className="p-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-800/40 space-y-3 shadow-xs"
              >
                {/* Top Row: Name and % / PhP Inputs */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex-1">
                    <input
                      type="text"
                      value={alloc.name}
                      onChange={e => {
                        const val = e.target.value;
                        setAllocations(prev =>
                          prev.map(a => (a.id === alloc.id ? { ...a, name: val } : a))
                        );
                        setHasSaved(false);
                      }}
                      placeholder="Allocation Name (e.g. Family Contribution)"
                      className="w-full text-sm font-semibold bg-transparent border-b border-zinc-200 dark:border-zinc-700 pb-1 text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                    />
                  </div>

                  <div className="flex items-center gap-2.5">
                    {/* Percentage */}
                    <div className="w-24 relative">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={alloc.percentage}
                        onChange={e => handlePercentageChange(alloc.id, e.target.value)}
                        className="w-full pr-5 pl-2 py-1 text-xs font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400">
                        %
                      </span>
                    </div>

                    {/* PhP Amount */}
                    <div className="w-32 relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400">
                        ₱
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={alloc.targetAmount}
                        onChange={e => handleAmountChange(alloc.id, e.target.value)}
                        className="w-full pl-6 pr-2 py-1 text-xs font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                      />
                    </div>

                    {/* Fill Rest */}
                    <button
                      type="button"
                      onClick={() => handleFillRemaining(alloc.id)}
                      title="Quick allocate remaining percentage"
                      className="px-2 py-1 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 rounded-lg whitespace-nowrap transition-colors"
                    >
                      Fill Rest
                    </button>

                    {allocations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveEnvelope(alloc.id)}
                        className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                        aria-label="Remove bucket"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Destination Bank / E-Wallet Selector Dropdown & Rollover Balance Visualizer */}
                <div className="pt-2 border-t border-zinc-200/80 dark:border-zinc-700/80 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                  <div className="md:col-span-5 flex items-center gap-2">
                    <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 shrink-0">
                      Store in Account:
                    </span>
                    <div className="flex-1 relative">
                      <select
                        value={alloc.assignedFundSourceId || currentAssignedSource?.id || ''}
                        onChange={e => handleAssignFundSource(alloc.id, e.target.value)}
                        className="w-full pl-2.5 pr-8 py-1.5 text-xs font-medium bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                      >
                        {fundSources.map(fs => (
                          <option key={fs.id} value={fs.id}>
                            {fs.name} ({formatCurrency(fs.balance)} current)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Rollover & Inflow Breakdown Math Banner */}
                  <div className="md:col-span-7 bg-white dark:bg-zinc-900 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 flex flex-wrap items-center justify-between text-xs font-mono gap-2">
                    <div className="flex items-center gap-1.5 text-zinc-500">
                      <span>Left in Account:</span>
                      <strong className="text-zinc-800 dark:text-zinc-200 tabular-nums">
                        {formatCurrency(currentAccountBalance)}
                      </strong>
                    </div>

                    <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <span>+ New Inflow:</span>
                      <strong className="tabular-nums">
                        +{formatCurrency(alloc.targetAmount)}
                      </strong>
                    </div>

                    <div className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400 font-bold border-l pl-2 border-zinc-200 dark:border-zinc-700">
                      <span>= Resulting:</span>
                      <strong className="tabular-nums">
                        {formatCurrency(projectedNewBalance)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Real-time Allocation Balance Status Bar */}
        <div className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          totalPercentage === 100
            ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
            : totalPercentage > 100
            ? 'bg-red-50/60 dark:bg-red-950/20 border-red-200 dark:border-red-800/60 text-red-800 dark:text-red-300'
            : 'bg-zinc-100/70 dark:bg-zinc-800/50 border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200'
        }`}>
          <div className="flex items-center gap-2.5">
            {totalPercentage === 100 ? (
              <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
            )}
            <div>
              <div className="text-xs font-bold">
                {totalPercentage === 100
                  ? 'Budget is 100% Balanced'
                  : totalPercentage > 100
                  ? `Overallocated by ${parseFloat((totalPercentage - 100).toFixed(1))}%`
                  : `Unallocated: ${unallocatedPercentage}% (${formatCurrency(unallocatedAmount)})`}
              </div>
              <div className="text-[11px] opacity-80">
                {totalPercentage === 100
                  ? 'Ready to save or deposit allocations into your chosen banks and wallets.'
                  : totalPercentage > 100
                  ? 'Reduce allocations so the total percentage equals 100%.'
                  : 'Click "Fill Rest" on any bucket above to automatically allocate remaining funds.'}
              </div>
            </div>
          </div>

          {/* Action Buttons: Save Plan vs Save & Deposit Into Accounts */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSavePlan}
              className="px-3.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
            >
              {hasSaved ? 'Plan Saved!' : 'Save Plan Only'}
            </button>

            <button
              type="button"
              onClick={handleDepositToFundSources}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors shadow-xs"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>Deposit to Accounts</span>
            </button>
          </div>
        </div>
      </div>

      {/* Deposit Success Modal */}
      {showDepositSuccess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                  New Income Deposited into Accounts!
                </h3>
                <p className="text-xs text-zinc-500">
                  Previous rollover balances have been preserved and combined with your new period allocation.
                </p>
              </div>
            </div>

            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 my-4 text-xs font-mono">
              {depositSummary.map(item => (
                <div key={item.sourceId} className="py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BankLogo id={item.sourceId} name={item.sourceName} size="sm" />
                    <div>
                      <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {item.sourceName}
                      </div>
                      <div className="text-[10px] text-zinc-400">
                        Rollover: {formatCurrency(item.oldBalance)} + Influx: {formatCurrency(item.depositAmount)}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-zinc-400 block">New Total Balance</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                      {formatCurrency(item.newBalance)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex justify-end">
              <button
                type="button"
                onClick={() => setShowDepositSuccess(false)}
                className="px-5 py-2 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors"
              >
                Close & View Balances
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Historical Annual Breakdown */}
      <div className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Historical Allocation Trends (2026)
          </h3>
          <p className="text-xs text-zinc-500">
            Annual overview of your income planning and allocation proportions per month
          </p>
        </div>

        <AnnualHistoricalChart incomePlans={incomePlans} />

        {/* Saved Plans Audit Table with Edit Action (No Deletion) */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-zinc-400" />
              <span>Saved Income Records ({incomePlans.length} Periods)</span>
            </span>
            <span className="text-[11px] text-zinc-400">Deletion disabled for audit security</span>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
            {incomePlans.map((plan) => (
              <div key={plan.periodKey} className="py-2.5 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-zinc-900 dark:text-zinc-100">
                    {plan.periodLabel}
                  </div>
                  <div className="text-[11px] text-zinc-400 font-mono">
                    Income: {formatCurrency(plan.totalIncome)} · {plan.allocations.length} Envelopes
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                    Locked & Preserved
                  </span>
                  <button
                    onClick={() => {
                      setCurrentPeriodKey(plan.periodKey);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Edit Plan</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
