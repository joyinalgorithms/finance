import React, { useState, useRef } from 'react';
import { 
  Plus, 
  Landmark, 
  Calendar, 
  AlertCircle, 
  CheckCircle2, 
  Edit3, 
  Trash2, 
  ArrowRight, 
  DollarSign,
  CreditCard,
  ShoppingBag,
  X,
  Check
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Expense, Loan } from '../../types/finance';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { ConfirmModal } from '../common/ConfirmModal';
import {
  addMoney,
  addMonthsToDateKey,
  calculateBNPLInstallmentAmount,
  calculateLoanPayment,
  getLocalDateKey,
  roundMoney,
} from '../../utils/financeMath';

export const LoansView: React.FC = () => {
  const {
    loans,
    addLoan,
    editLoan,
    deleteLoan,
    payLoanInstallment,
    payBNPLInstallment,
    fundSources,
    totalOutstandingLoans,
    expenses,
  } = useFinance();
  const assetFundSources = fundSources.filter(source => source.type !== 'credit_card');

  // Add / Edit Loan Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [lender, setLender] = useState('');
  const [principal, setPrincipal] = useState('');
  const [remainingBalance, setRemainingBalance] = useState('');
  const [monthlyPayment, setMonthlyPayment] = useState('');
  const [nextDueDate, setNextDueDate] = useState('');
  const [interestRate, setInterestRate] = useState('6.0');
  const [totalMonths, setTotalMonths] = useState('24');
  const [remainingMonths, setRemainingMonths] = useState('12');
  const [category, setCategory] = useState<Loan['category']>('Personal');
  const [notes, setNotes] = useState('');
  const [loanFormError, setLoanFormError] = useState('');

  // Pay Installment Modal
  const [payingLoan, setPayingLoan] = useState<Loan | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payFundSourceId, setPayFundSourceId] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const loanPaymentInProgress = useRef(false);
  const [payingBnplExpense, setPayingBnplExpense] = useState<Expense | null>(null);
  const [bnplPaymentSourceId, setBnplPaymentSourceId] = useState('');
  const [bnplPaymentError, setBnplPaymentError] = useState('');
  const [bnplPaymentSuccess, setBnplPaymentSuccess] = useState(false);
  const bnplPaymentInProgress = useRef(false);
  const [paySuccess, setPaySuccess] = useState(false);

  // Delete Modal
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingLoan(null);
    setLoanFormError('');
    setName('');
    setLender('');
    setPrincipal('');
    setRemainingBalance('');
    setMonthlyPayment('');
    setNextDueDate(getLocalDateKey());
    setInterestRate('6.0');
    setTotalMonths('24');
    setRemainingMonths('12');
    setCategory('Personal');
    setNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (loan: Loan) => {
    setEditingLoan(loan);
    setLoanFormError('');
    setName(loan.name);
    setLender(loan.lender);
    setPrincipal(String(loan.principalAmount));
    setRemainingBalance(String(loan.remainingBalance));
    setMonthlyPayment(String(loan.monthlyPayment));
    setNextDueDate(loan.nextDueDate);
    setInterestRate(String(loan.interestRate));
    setTotalMonths(String(loan.totalMonths));
    setRemainingMonths(String(loan.remainingMonths));
    setCategory(loan.category);
    setNotes(loan.notes || '');
    setIsModalOpen(true);
  };

  const handleSaveLoan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !lender.trim()) {
      setLoanFormError('Enter both the loan name and lender.');
      return;
    }

    const principalNum = roundMoney(Number(principal));
    const remainingNum = roundMoney(Number(remainingBalance));
    const paymentNum = roundMoney(Number(monthlyPayment));
    const annualRate = Number(interestRate);
    const monthsRemaining = Number(remainingMonths);
    if (
      !Number.isFinite(principalNum) || principalNum <= 0 ||
      !Number.isFinite(remainingNum) || remainingNum < 0 || remainingNum > principalNum ||
      !Number.isFinite(paymentNum) || paymentNum <= 0 ||
      !Number.isFinite(annualRate) || annualRate < 0 ||
      !Number.isInteger(monthsRemaining) || monthsRemaining < 0 ||
      !nextDueDate
    ) {
      setLoanFormError('Check the amounts, interest rate, remaining months, and due date. Balances must be between zero and the principal.');
      return;
    }

    setLoanFormError('');
    if (editingLoan) {
      editLoan(editingLoan.id, {
        name: name.trim(),
        lender: lender.trim(),
        principalAmount: principalNum,
        remainingBalance: remainingNum,
        monthlyPayment: paymentNum,
        nextDueDate,
        interestRate: annualRate,
        totalMonths: parseInt(totalMonths) || 24,
        remainingMonths: monthsRemaining,
        category,
        status: remainingNum === 0 ? 'Paid Off' : 'Active',
        notes: notes.trim() || undefined,
      });
    } else {
      addLoan({
        name: name.trim(),
        lender: lender.trim(),
        principalAmount: principalNum,
        remainingBalance: remainingNum,
        monthlyPayment: paymentNum,
        nextDueDate,
        interestRate: annualRate,
        totalMonths: parseInt(totalMonths) || 24,
        remainingMonths: monthsRemaining,
        category,
        status: remainingNum <= 0 ? 'Paid Off' : 'Active',
        notes: notes.trim() || undefined,
      });
    }

    setIsModalOpen(false);
  };

  const openPayModal = (loan: Loan) => {
    setPayingLoan(loan);
    const payoff = calculateLoanPayment(
      loan.remainingBalance,
      loan.monthlyPayment,
      loan.interestRate,
    ).payoffAmount;
    setPayAmount(String(Math.min(roundMoney(loan.monthlyPayment), payoff)));
    setPayFundSourceId(assetFundSources[0]?.id || '');
    setPaySuccess(false);
    setPaymentError('');
    loanPaymentInProgress.current = false;
  };

  const handleExecutePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (loanPaymentInProgress.current) return;
    if (!payingLoan || !payFundSourceId) {
      setPaymentError('Select an account to pay from.');
      return;
    }
    const amount = roundMoney(Number(payAmount));
    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError('Enter a payment amount greater than zero.');
      return;
    }
    try {
      loanPaymentInProgress.current = true;
      payLoanInstallment(payingLoan.id, amount, payFundSourceId);
      setPaymentError('');
      setPaySuccess(true);
      setTimeout(() => {
        loanPaymentInProgress.current = false;
        setPaySuccess(false);
        setPayingLoan(null);
      }, 1200);
    } catch (cause) {
      loanPaymentInProgress.current = false;
      setPaymentError(cause instanceof Error ? cause.message : 'Unable to record this loan payment.');
    }
  };

  const totalMonthlyObligation = loans
    .filter(l => l.status === 'Active')
    .reduce((sum, l) => addMoney(sum, l.monthlyPayment), 0);
  const bnplPlans = expenses.filter(
    expense => expense.paymentMethod === 'bnpl' && expense.bnplDetails,
  );

  const openBnplPayment = (expense: Expense) => {
    setPayingBnplExpense(expense);
    setBnplPaymentSourceId(assetFundSources[0]?.id || '');
    setBnplPaymentError('');
    setBnplPaymentSuccess(false);
    bnplPaymentInProgress.current = false;
  };

  const handleExecuteBnplPayment = (event: React.FormEvent) => {
    event.preventDefault();
    if (bnplPaymentInProgress.current) return;
    if (!payingBnplExpense || !bnplPaymentSourceId) {
      setBnplPaymentError('Select a fund source account to pay from.');
      return;
    }
    try {
      bnplPaymentInProgress.current = true;
      payBNPLInstallment(payingBnplExpense.id, bnplPaymentSourceId);
      setBnplPaymentError('');
      setBnplPaymentSuccess(true);
      setTimeout(() => {
        bnplPaymentInProgress.current = false;
        setBnplPaymentSuccess(false);
        setPayingBnplExpense(null);
      }, 1200);
    } catch (cause) {
      bnplPaymentInProgress.current = false;
      setBnplPaymentError(cause instanceof Error ? cause.message : 'Unable to record this BNPL payment.');
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
            Debt Management & Liabilities
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Loans & Credit Facilities
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Track bank loans, government credit (SSS / Pag-IBIG), auto & personal obligations, and due dates.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Loan Account</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
          <div className="text-xs text-zinc-500 font-medium">Total Outstanding Loan Debt</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-1">
            {formatCurrency(totalOutstandingLoans)}
          </div>
          <div className="text-xs text-zinc-400 mt-0.5">
            Across {loans.filter(l => l.status === 'Active').length} active facilities
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
          <div className="text-xs text-zinc-500 font-medium">Monthly Amortization Total</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
            {formatCurrency(totalMonthlyObligation)}
          </div>
          <div className="text-xs text-zinc-400 mt-0.5">Due per monthly pay cycle</div>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
          <div className="text-xs text-zinc-500 font-medium">Nearest Upcoming Due Date</div>
          <div className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">
            {loans.filter(l => l.status === 'Active').sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))[0]?.nextDueDate
              ? formatDate(loans.filter(l => l.status === 'Active').sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))[0].nextDueDate)
              : 'None'}
          </div>
          <div className="text-xs text-zinc-400 mt-0.5">
            {loans.filter(l => l.status === 'Active').sort((a, b) => a.nextDueDate.localeCompare(b.nextDueDate))[0]?.name || 'All loans paid up'}
          </div>
        </div>
      </div>

      {/* Loans Grid / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loans.map(loan => {
          const isPaid = loan.status === 'Paid Off';
          const progressPct = loan.principalAmount > 0
            ? Math.max(0, Math.min(100, Math.round(((loan.principalAmount - loan.remainingBalance) / loan.principalAmount) * 100)))
            : 100;

          return (
            <div
              key={loan.id}
              className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 px-2 py-0.5 rounded">
                      {loan.category} Loan
                    </span>
                    <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-1.5 leading-snug">
                      {loan.name}
                    </h3>
                    <div className="text-xs text-zinc-500">
                      Lender: <strong className="text-zinc-800 dark:text-zinc-200">{loan.lender}</strong> · {loan.interestRate}% p.a.
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(loan)}
                      className="p-1.5 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors"
                      title="Edit loan"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTargetId(loan.id)}
                      className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                      title="Delete loan record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Balances */}
                <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-zinc-500">Remaining Balance:</span>
                    <span className="text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(loan.remainingBalance)}
                    </span>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${progressPct}%` }}
                        className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                      <span>{progressPct}% Repaid</span>
                      <span>Principal: {formatCurrency(loan.principalAmount)}</span>
                    </div>
                  </div>
                </div>

                {/* Due Date & Monthly Amortization */}
                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl mt-3 flex items-center justify-between text-xs font-mono">
                  <div>
                    <span className="text-[10px] text-zinc-400 uppercase block">Next Due Date</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {formatDate(loan.nextDueDate)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-zinc-400 uppercase block">Monthly Due</span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">
                      {formatCurrency(loan.monthlyPayment)}
                    </span>
                  </div>
                </div>

                {loan.notes && (
                  <p className="text-xs text-zinc-500 italic mt-2">
                    {loan.notes}
                  </p>
                )}
              </div>

              {/* Action */}
              <div className="pt-2">
                {!isPaid ? (
                  <button
                    type="button"
                    onClick={() => openPayModal(loan)}
                    className="w-full py-2 px-3 text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Pay Monthly Amortization</span>
                  </button>
                ) : (
                  <div className="py-2 text-center text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Loan Fully Paid Off</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">BNPL Installment Plans</h2>
          <p className="text-xs text-zinc-500">
            Payments reduce your fund balance and restore the provider’s available limit. The final installment adjusts for cent rounding.
          </p>
        </div>
        {bnplPlans.length === 0 ? (
          <p className="rounded-xl border border-zinc-200 bg-white p-5 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
            No BNPL purchases yet. Record a purchase from Add Expense to track its installments.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bnplPlans.map(expense => {
              const details = expense.bnplDetails!;
              const payments = details.payments || [];
              const installmentsPaid = details.installmentsPaid ?? payments.length;
              const paidAmount = payments.length > 0
                ? payments.reduce((sum, payment) => addMoney(sum, payment.amount), 0)
                : roundMoney(details.monthlyPayment * installmentsPaid);
              const remainingAmount = roundMoney(Math.max(0, details.totalAmount - paidAmount));
              const nextInstallment = calculateBNPLInstallmentAmount(
                details.totalAmount,
                details.monthlyPayment,
                paidAmount,
              );
              const isPaid = installmentsPaid >= details.installments || remainingAmount <= 0;
              const dueDate = addMonthsToDateKey(details.firstDueDate, installmentsPaid);

              return (
                <article
                  key={expense.id}
                  className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
                        <ShoppingBag className="h-4 w-4" />
                        {details.providerName}
                      </div>
                      <h3 className="mt-1 truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                        {expense.itemName}
                      </h3>
                    </div>
                    <span className="shrink-0 font-mono text-xs text-zinc-500">
                      {installmentsPaid}/{details.installments} paid
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-zinc-500">Outstanding</span>
                      <p className="mt-0.5 font-mono font-bold text-zinc-900 dark:text-zinc-100">
                        {formatCurrency(remainingAmount)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-zinc-500">{isPaid ? 'Status' : `Next due ${formatDate(dueDate)}`}</span>
                      <p className="mt-0.5 font-mono font-bold text-zinc-900 dark:text-zinc-100">
                        {isPaid ? 'Paid in full' : formatCurrency(nextInstallment)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${Math.min(100, (installmentsPaid / details.installments) * 100)}%` }}
                    />
                  </div>
                  {!isPaid && (
                    <button
                      type="button"
                      onClick={() => openBnplPayment(expense)}
                      className="mt-4 w-full rounded-lg bg-zinc-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100"
                    >
                      Pay Next Installment
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Pay Installment Modal */}
      {payingLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6">
            <button
              onClick={() => {
                loanPaymentInProgress.current = false;
                setPayingLoan(null);
              }}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-1">
              Pay Loan Amortization
            </h3>
            <p className="text-xs text-zinc-500 mb-4">
              Paying for: <strong className="text-zinc-800 dark:text-zinc-200">{payingLoan.name}</strong>
            </p>

            {paySuccess ? (
              <div className="py-8 text-center text-sm font-semibold text-emerald-600 dark:text-emerald-400 flex flex-col items-center gap-2">
                <Check className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/50 p-1.5" />
                <span>Payment Logged & Loan Balance Reduced!</span>
              </div>
            ) : (
              <form onSubmit={handleExecutePayment} className="space-y-4 text-xs">
                {paymentError && (
                  <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                    {paymentError}
                  </p>
                )}
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Select Fund Source Account to Pay From *
                  </label>
                  <select
                    value={payFundSourceId}
                    onChange={e => setPayFundSourceId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  >
                    {assetFundSources.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({formatCurrency(s.balance)} available)
                      </option>
                    ))}
                    {assetFundSources.length === 0 && (
                      <option value="">Add a cash, bank, or e-wallet account first</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Payment Amount (₱) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    value={payAmount}
                    onChange={e => setPayAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>

                <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl space-y-1 font-mono text-[11px] text-zinc-500">
                  {(() => {
                    const payment = Number(payAmount);
                    const breakdown = calculateLoanPayment(
                      payingLoan.remainingBalance,
                      Number.isFinite(payment) ? payment : 0,
                      payingLoan.interestRate,
                    );
                    return (
                      <>
                        <div className="flex justify-between">
                          <span>Estimated Interest (monthly):</span>
                          <span>{formatCurrency(breakdown.interest)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Principal Paid:</span>
                          <span>{formatCurrency(breakdown.principalPaid)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Current Loan Balance:</span>
                          <span>{formatCurrency(payingLoan.remainingBalance)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-zinc-800 dark:text-zinc-200">
                          <span>Balance After Payment:</span>
                          <span>{formatCurrency(breakdown.remainingBalance)}</span>
                        </div>
                      </>
                    );
                  })()}
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      loanPaymentInProgress.current = false;
                      setPayingLoan(null);
                    }}
                    className="px-4 py-2 font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loanPaymentInProgress.current}
                    className="px-5 py-2 font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors"
                  >
                    {loanPaymentInProgress.current ? 'Recording…' : 'Submit Payment'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {payingBnplExpense?.bnplDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/70 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => {
                bnplPaymentInProgress.current = false;
                setPayingBnplExpense(null);
              }}
              className="absolute right-4 top-4 p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              aria-label="Close payment dialog"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Pay BNPL Installment</h3>
            <p className="mt-1 text-xs text-zinc-500">
              {payingBnplExpense.itemName} · {payingBnplExpense.bnplDetails.providerName}
            </p>
            {bnplPaymentSuccess ? (
              <div className="py-8 text-center text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                Installment payment recorded.
              </div>
            ) : (
              <form onSubmit={handleExecuteBnplPayment} className="mt-5 space-y-4">
                {bnplPaymentError && (
                  <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                    {bnplPaymentError}
                  </p>
                )}
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  Pay from
                  <select
                    value={bnplPaymentSourceId}
                    onChange={event => setBnplPaymentSourceId(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
                  >
                    <option value="">Select an account</option>
                    {assetFundSources.map(source => (
                      <option key={source.id} value={source.id}>
                        {source.name} ({formatCurrency(source.balance)})
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-xs dark:bg-zinc-800">
                  <span className="text-zinc-500">Next installment amount</span>
                  <strong className="font-mono text-zinc-900 dark:text-zinc-100">
                    {formatCurrency(calculateBNPLInstallmentAmount(
                      payingBnplExpense.bnplDetails.totalAmount,
                      payingBnplExpense.bnplDetails.monthlyPayment,
                      payingBnplExpense.bnplDetails.payments && payingBnplExpense.bnplDetails.payments.length > 0
                        ? payingBnplExpense.bnplDetails.payments.reduce((sum, payment) => addMoney(sum, payment.amount), 0)
                        : roundMoney(payingBnplExpense.bnplDetails.monthlyPayment * (payingBnplExpense.bnplDetails.installmentsPaid || 0)),
                    ))}
                  </strong>
                </div>
                <div className="flex justify-end gap-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      bnplPaymentInProgress.current = false;
                      setPayingBnplExpense(null);
                    }}
                    className="px-3 py-2 text-xs text-zinc-500"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={bnplPaymentInProgress.current}
                    className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-zinc-900"
                  >
                    {bnplPaymentInProgress.current ? 'Recording…' : 'Record Payment'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Loan Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6 my-6">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mb-4">
              {editingLoan ? 'Edit Loan Account' : 'Add Loan Account'}
            </h3>

            <form onSubmit={handleSaveLoan} className="space-y-4 text-xs">
              {loanFormError && (
                <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                  {loanFormError}
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Loan Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pag-IBIG MPL, BDO Loan"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Lender / Institution *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pag-IBIG, BDO, SSS"
                    value={lender}
                    onChange={e => setLender(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Principal Amount (₱) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    placeholder="50000"
                    value={principal}
                    onChange={e => setPrincipal(e.target.value.replace(/[^0-9.]/g, ''))}
                    className="w-full px-3 py-2 font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Current Remaining Balance (₱) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    placeholder="35000"
                    value={remainingBalance}
                    onChange={e => setRemainingBalance(e.target.value.replace(/[^0-9.]/g, ''))}
                    className="w-full px-3 py-2 font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Monthly Amortization (₱) *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    required
                    placeholder="2500"
                    value={monthlyPayment}
                    onChange={e => setMonthlyPayment(e.target.value.replace(/[^0-9.]/g, ''))}
                    className="w-full px-3 py-2 font-mono tabular-nums text-right bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Next Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={nextDueDate}
                    onChange={e => setNextDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Interest (% p.a.)
                  </label>
                  <input
                    type="text"
                    placeholder="6.0"
                    value={interestRate}
                    onChange={e => setInterestRate(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value as Loan['category'])}
                    className="w-full px-2.5 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  >
                    <option value="Personal">Personal</option>
                    <option value="Government">Government</option>
                    <option value="Auto">Auto</option>
                    <option value="Housing">Housing</option>
                    <option value="Education">Education</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Months Left
                  </label>
                  <input
                    type="number"
                    value={remainingMonths}
                    onChange={e => setRemainingMonths(e.target.value)}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={e => setNotes(e.target.value)}
                  placeholder="e.g. Account number, deduction arrangement, special terms"
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 font-medium text-zinc-600 dark:text-zinc-400"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors"
                >
                  {editingLoan ? 'Update Loan' : 'Create Loan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteTargetId !== null}
        title="Delete Loan Facility"
        message="Are you sure you want to delete this loan record? It will be removed from your upcoming due obligations."
        confirmLabel="Delete Loan"
        onConfirm={() => {
          if (deleteTargetId) {
            deleteLoan(deleteTargetId);
            setDeleteTargetId(null);
          }
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
