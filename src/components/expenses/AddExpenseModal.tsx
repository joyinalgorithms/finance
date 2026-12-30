import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, CreditCard, Banknote, Sparkles, AlertCircle, ShoppingBag, Plus } from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { ExpenseCategory, PaymentMethod } from '../../types/finance';
import { formatCurrency } from '../../utils/formatters';
import { addMonthsToDateKey, getLocalDateKey, roundMoney } from '../../utils/financeMath';

const CATEGORIES: ExpenseCategory[] = [
  'Food & Dining',
  'Bills & Utilities',
  'Groceries',
  'Transportation',
  'Shopping & Goods',
  'Housing & Rent',
  'Health & Wellness',
  'Family Contribution',
  'Entertainment',
  'Education & Learning',
  'Savings & Investments',
  'Loan & Debt Repayment',
  'Other',
];

export const AddExpenseModal: React.FC = () => {
  const {
    isAddExpenseOpen,
    setIsAddExpenseOpen,
    pendingExpensePrefill,
    setPendingExpensePrefill,
    fundSources,
    currentIncomePlan,
    incomePlans,
    currentPeriodKey,
    wishlist,
    bnplAccounts,
    addBNPLAccount,
    addExpense,
  } = useFinance();

  const [itemName, setItemName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food & Dining');
  const [date, setDate] = useState(getLocalDateKey);
  const [fundSourceId, setFundSourceId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [allocationId, setAllocationId] = useState('');
  const [notes, setNotes] = useState('');
  const [linkedWishlistId, setLinkedWishlistId] = useState<string | undefined>(undefined);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitInProgress = useRef(false);

  // BNPL specific fields
  const [selectedBnplId, setSelectedBnplId] = useState('');
  const [installments, setInstallments] = useState(3);
  const [bnplDueDate, setBnplDueDate] = useState(() => addMonthsToDateKey(getLocalDateKey(), 1));
  const [showAddBnplInline, setShowAddBnplInline] = useState(false);
  const [newBnplProvider, setNewBnplProvider] = useState('');
  const [newBnplLimit, setNewBnplLimit] = useState('20000');
  const expensePeriodKey = date.slice(0, 7);
  const expenseIncomePlan = incomePlans.find(plan => plan.periodKey === expensePeriodKey)
    || (expensePeriodKey === currentPeriodKey ? currentIncomePlan : undefined);
  const expenseAllocations = expenseIncomePlan?.allocations || [];
  const cashFundSources = fundSources.filter(source => source.type !== 'credit_card');
  const creditCardSources = fundSources.filter(source => source.type === 'credit_card');
  const paymentSources = paymentMethod === 'credit' ? creditCardSources : cashFundSources;

  useEffect(() => {
    if (isAddExpenseOpen) {
      if (pendingExpensePrefill) {
        setItemName(pendingExpensePrefill.itemName || '');
        setAmount(pendingExpensePrefill.amount ? String(pendingExpensePrefill.amount) : '');
        setCategory(pendingExpensePrefill.category || 'Food & Dining');
        if (pendingExpensePrefill.date) setDate(pendingExpensePrefill.date);
        if (pendingExpensePrefill.fundSourceId) setFundSourceId(pendingExpensePrefill.fundSourceId);
        if (pendingExpensePrefill.paymentMethod) setPaymentMethod(pendingExpensePrefill.paymentMethod);
        if (pendingExpensePrefill.allocationId) setAllocationId(pendingExpensePrefill.allocationId);
        if (pendingExpensePrefill.notes) setNotes(pendingExpensePrefill.notes);
        if (pendingExpensePrefill.linkedWishlistId) setLinkedWishlistId(pendingExpensePrefill.linkedWishlistId);
      } else {
        setItemName('');
        setAmount('');
        setCategory('Food & Dining');
        setDate(getLocalDateKey());
        setPaymentMethod('cash');
        setNotes('');
        setLinkedWishlistId(undefined);
      }

      if (!fundSourceId && fundSources.length > 0) {
        setFundSourceId(fundSources[0].id);
      }
      if (!selectedBnplId && bnplAccounts.length > 0) {
        setSelectedBnplId(bnplAccounts[0].id);
      }
      setErrorMsg('');
      setShowAddBnplInline(false);
    }
  }, [isAddExpenseOpen, pendingExpensePrefill, fundSources, bnplAccounts]);

  useEffect(() => {
    if (paymentMethod !== 'bnpl' && !paymentSources.some(source => source.id === fundSourceId)) {
      setFundSourceId(paymentSources[0]?.id || '');
    }
  }, [paymentMethod, fundSourceId, paymentSources]);

  useEffect(() => {
    if (!isAddExpenseOpen) return;
    if (!expenseAllocations.some(allocation => allocation.id === allocationId)) {
      setAllocationId(expenseAllocations[0]?.id || '');
    }
  }, [isAddExpenseOpen, expenseAllocations, allocationId]);

  if (!isAddExpenseOpen) return null;

  const handleClose = () => {
    submitInProgress.current = false;
    setIsSubmitting(false);
    setIsAddExpenseOpen(false);
    setPendingExpensePrefill(null);
  };

  const handleSelectWishlist = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    if (!selectedId) {
      setLinkedWishlistId(undefined);
      return;
    }
    const item = wishlist.find(w => w.id === selectedId);
    if (item) {
      setItemName(item.itemName);
      setAmount(String(item.estimatedPrice));
      setCategory(item.category);
      setLinkedWishlistId(item.id);
      if (item.notes) {
        setNotes(prev => (prev ? `${prev} · Wishlist: ${item.notes}` : `Wishlist item: ${item.notes}`));
      }
    }
  };

  const selectedSource = paymentSources.find(f => f.id === fundSourceId);
  const selectedBnplAccount = bnplAccounts.find(b => b.id === selectedBnplId);

  const numAmount = parseFloat(amount) || 0;
  const monthlyBnplAmount = installments > 0 ? roundMoney(numAmount / installments) : numAmount;

  const handleCreateBnplInline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBnplProvider.trim()) return;
    const limit = roundMoney(Number(newBnplLimit));
    if (!Number.isFinite(limit) || limit <= 0) {
      setErrorMsg('Enter a BNPL credit limit greater than zero.');
      return;
    }
    addBNPLAccount({
      providerName: newBnplProvider.trim(),
      creditLimit: limit,
      usedAmount: 0,
      availableLimit: limit,
      billingDay: 20,
      dueDay: 5,
      color: '#FB923C',
    });
    setNewBnplProvider('');
    setShowAddBnplInline(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitInProgress.current) return;

    if (!itemName.trim()) {
      setErrorMsg('Please enter an item name');
      return;
    }
    if (isNaN(numAmount) || numAmount <= 0) {
      setErrorMsg('Please enter a valid amount greater than 0');
      return;
    }
    if (paymentMethod === 'cash' && !fundSourceId) {
      setErrorMsg('Please select a fund source to subtract from');
      return;
    }
    if (paymentMethod === 'credit' && !creditCardSources.some(source => source.id === fundSourceId)) {
      setErrorMsg('Please select a credit-card account. Add one from Fund Sources & Cards if needed.');
      return;
    }
    if (paymentMethod === 'bnpl' && !selectedBnplId) {
      setErrorMsg('Please select a Buy Now Pay Later account');
      return;
    }
    const allocObj = expenseAllocations.find(a => a.id === allocationId);
    if (expenseAllocations.length > 0 && !allocObj) {
      setErrorMsg('Please select a budget allocation bucket');
      return;
    }

    const sourceObj = paymentSources.find(s => s.id === fundSourceId);

    const bnplDetails = paymentMethod === 'bnpl' && selectedBnplAccount ? {
      bnplAccountId: selectedBnplAccount.id,
      providerName: selectedBnplAccount.providerName,
      totalAmount: roundMoney(numAmount),
      installments,
      monthlyPayment: monthlyBnplAmount,
      firstDueDate: bnplDueDate,
    } : undefined;

    submitInProgress.current = true;
    setIsSubmitting(true);
    try {
      addExpense({
        itemName: itemName.trim(),
        amount: roundMoney(numAmount),
        category,
        date,
        fundSourceId: sourceObj?.id || 'cash',
        fundSourceName: sourceObj?.name || 'Cash',
        paymentMethod,
        allocationId: allocObj?.id || 'unallocated',
        allocationName: allocObj?.name || 'Unallocated',
        notes: notes.trim() || undefined,
        linkedWishlistId,
        bnplDetails,
      });
      handleClose();
    } catch (cause) {
      submitInProgress.current = false;
      setIsSubmitting(false);
      setErrorMsg(cause instanceof Error ? cause.message : 'Unable to record this expense.');
    }
  };

  const availableWishlist = wishlist.filter(w => w.status !== 'Purchased' || w.id === linkedWishlistId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="relative w-full max-w-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6 sm:p-7 overflow-hidden my-6"
      >
        <button
          onClick={handleClose}
          className="absolute top-5 right-5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors p-1"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
            New Transaction
          </div>
          <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Log Expense or BNPL Purchase
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Deduct from liquid accounts, charge to credit, or log as a Buy Now Pay Later installment plan.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 rounded-lg flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Wishlist Pick Helper */}
          {availableWishlist.length > 0 && (
            <div className="p-2.5 bg-zinc-50 dark:bg-zinc-800/40 rounded-lg border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Purchasing a Wishlist Item?
              </span>
              <select
                value={linkedWishlistId || ''}
                onChange={handleSelectWishlist}
                className="text-xs py-1 px-2.5 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-md text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
              >
                <option value="">-- Choose from Wishlist ({availableWishlist.length}) --</option>
                {availableWishlist.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.itemName} ({formatCurrency(w.estimatedPrice)})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Item Name */}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Item / Expense Name *
            </label>
            <input
              type="text"
              required
              value={itemName}
              onChange={e => setItemName(e.target.value)}
              placeholder="e.g. Uniqlo Jacket, Meralco Bill, Groceries, Dining"
              className="w-full px-3.5 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
            />
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Amount (PhP ₱) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-zinc-400">
                  ₱
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={amount}
                  onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                  placeholder="0.00"
                  className="w-full pl-7 pr-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Date Purchased *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Payment Method Selector (3 Options: Cash, Credit, BNPL) */}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Payment Method *
            </label>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 dark:bg-zinc-800 rounded-lg">
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  paymentMethod === 'cash'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                <Banknote className="w-3.5 h-3.5" />
                <span>Cash / Debit</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('credit')}
                className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  paymentMethod === 'credit'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Credit Card</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('bnpl')}
                className={`flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  paymentMethod === 'bnpl'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Pay Later (BNPL)</span>
              </button>
            </div>
          </div>

          {/* Conditional Sub-panel based on Payment Method */}
          {paymentMethod === 'bnpl' ? (
            <div className="p-3.5 bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                  Buy Now Pay Later Details
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddBnplInline(prev => !prev)}
                  className="text-[11px] text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>{showAddBnplInline ? 'Cancel' : 'New BNPL Provider'}</span>
                </button>
              </div>

              {showAddBnplInline ? (
                <div className="p-2.5 bg-white dark:bg-zinc-900 rounded-lg border border-amber-200 dark:border-amber-800 space-y-2">
                  <div className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                    Add New BNPL Account
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Provider (e.g. Salmon, Atome)"
                      value={newBnplProvider}
                      onChange={e => setNewBnplProvider(e.target.value)}
                      className="px-2.5 py-1 text-xs bg-zinc-50 dark:bg-zinc-800 border rounded"
                    />
                    <input
                      type="text"
                      placeholder="Credit Limit (e.g. 20000)"
                      value={newBnplLimit}
                      onChange={e => setNewBnplLimit(e.target.value)}
                      className="px-2.5 py-1 text-xs bg-zinc-50 dark:bg-zinc-800 border rounded"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateBnplInline}
                    className="w-full py-1 text-xs font-semibold bg-amber-600 text-white rounded"
                  >
                    Save BNPL Line
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                      Select BNPL Provider Account *
                    </label>
                    <select
                      value={selectedBnplId}
                      onChange={e => setSelectedBnplId(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                    >
                      {bnplAccounts.map(b => (
                        <option key={b.id} value={b.id}>
                          {b.providerName} ({formatCurrency(b.availableLimit)} limit remaining)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        Installment Terms
                      </label>
                      <select
                        value={installments}
                        onChange={e => setInstallments(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                      >
                        <option value={1}>1 Month (Next Billing)</option>
                        <option value={2}>2 Months (Bi-monthly)</option>
                        <option value={3}>3 Months</option>
                        <option value={4}>4 Months (Pay in 4)</option>
                        <option value={6}>6 Months</option>
                        <option value={12}>12 Months</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                        First Installment Due Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={bnplDueDate}
                        onChange={e => setBnplDueDate(e.target.value)}
                        className="w-full px-2.5 py-1 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  </div>

                  <div className="p-2 bg-white dark:bg-zinc-900 rounded-lg flex items-center justify-between text-xs font-mono">
                    <span className="text-zinc-500">Monthly Payment:</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {formatCurrency(monthlyBnplAmount)} / month ({installments} mos)
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Account picker for Cash/Debit or Credit Card */
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {paymentMethod === 'credit' ? 'Credit Card Account *' : 'Cash / Debit Account (Subtracting From) *'}
                </label>
                {selectedSource && (
                  <span className="text-xs font-mono tabular-nums text-zinc-500">
                    {paymentMethod === 'credit'
                      ? `${formatCurrency(Math.max(0, (selectedSource.creditLimit || 0) - selectedSource.balance))} available credit`
                      : `${formatCurrency(selectedSource.balance)} available`}
                  </span>
                )}
              </div>
              <select
                value={fundSourceId}
                onChange={e => setFundSourceId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
              >
                {paymentSources.map(fs => (
                  <option key={fs.id} value={fs.id}>
                    {paymentMethod === 'credit'
                      ? `${fs.name} (${formatCurrency(Math.max(0, (fs.creditLimit || 0) - fs.balance))} available credit)`
                      : `${fs.name} (${formatCurrency(fs.balance)} available)`}
                  </option>
                ))}
              </select>
              {paymentMethod === 'credit' && creditCardSources.length === 0 && (
                <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
                  No credit-card accounts yet. Add one in Fund Sources & Cards before recording a credit purchase.
                </p>
              )}
            </div>
          )}

          {/* Category & Budget Allocation Bucket */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Budget Allocation Bucket
              </label>
              {expenseAllocations.length > 0 ? (
                <select
                  value={allocationId}
                  onChange={e => setAllocationId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                >
                  {expenseAllocations.map(alloc => (
                    <option key={alloc.id} value={alloc.id}>
                      {alloc.name} ({alloc.percentage}%)
                    </option>
                  ))}
                </select>
              ) : (
                <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800">
                  No saved budget plan for this month. This expense will be recorded as unallocated.
                </p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
              Notes / Receipt Details (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="e.g. Order #, store branch, warranty info"
              className="w-full px-3 py-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-3 flex items-center justify-end gap-3 border-t border-zinc-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors shadow-xs"
            >
              {isSubmitting ? 'Recording…' : `Record ${paymentMethod === 'bnpl' ? 'BNPL Plan' : 'Expense'}`}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
