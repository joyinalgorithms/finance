import React, { useState } from 'react';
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
  X,
  Check
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { Loan } from '../../types/finance';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { ConfirmModal } from '../common/ConfirmModal';

export const LoansView: React.FC = () => {
  const {
    loans,
    addLoan,
    editLoan,
    deleteLoan,
    payLoanInstallment,
    fundSources,
    totalOutstandingLoans,
  } = useFinance();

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

  // Pay Installment Modal
  const [payingLoan, setPayingLoan] = useState<Loan | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payFundSourceId, setPayFundSourceId] = useState('');
  const [paySuccess, setPaySuccess] = useState(false);

  // Delete Modal
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingLoan(null);
    setName('');
    setLender('');
    setPrincipal('');
    setRemainingBalance('');
    setMonthlyPayment('');
    setNextDueDate(new Date().toISOString().split('T')[0]);
    setInterestRate('6.0');
    setTotalMonths('24');
    setRemainingMonths('12');
    setCategory('Personal');
    setNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (loan: Loan) => {
    setEditingLoan(loan);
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
    if (!name.trim() || !lender.trim()) return;

    const principalNum = parseFloat(principal) || 0;
    const remainingNum = parseFloat(remainingBalance) || principalNum;
    const paymentNum = parseFloat(monthlyPayment) || 0;

    if (editingLoan) {
      editLoan(editingLoan.id, {
        name: name.trim(),
        lender: lender.trim(),
        principalAmount: principalNum,
        remainingBalance: remainingNum,
        monthlyPayment: paymentNum,
        nextDueDate,
        interestRate: parseFloat(interestRate) || 0,
        totalMonths: parseInt(totalMonths) || 24,
        remainingMonths: parseInt(remainingMonths) || 12,
        category,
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
        interestRate: parseFloat(interestRate) || 0,
        totalMonths: parseInt(totalMonths) || 24,
        remainingMonths: parseInt(remainingMonths) || 12,
        category,
        status: remainingNum <= 0 ? 'Paid Off' : 'Active',
        notes: notes.trim() || undefined,
      });
    }

    setIsModalOpen(false);
  };

  const openPayModal = (loan: Loan) => {
    setPayingLoan(loan);
    setPayAmount(String(loan.monthlyPayment));
    setPayFundSourceId(fundSources[0]?.id || '');
    setPaySuccess(false);
  };

  const handleExecutePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingLoan || !payFundSourceId) return;
    const amount = parseFloat(payAmount) || 0;
    if (amount <= 0) return;

    payLoanInstallment(payingLoan.id, amount, payFundSourceId);
    setPaySuccess(true);
    setTimeout(() => {
      setPaySuccess(false);
      setPayingLoan(null);
    }, 1200);
  };

  const totalMonthlyObligation = loans
    .filter(l => l.status === 'Active')
    .reduce((sum, l) => sum + l.monthlyPayment, 0);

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
            {loans.filter(l => l.status === 'Active')[0]?.nextDueDate ? formatDate(loans.filter(l => l.status === 'Active')[0].nextDueDate) : 'None'}
          </div>
          <div className="text-xs text-zinc-400 mt-0.5">
            {loans.filter(l => l.status === 'Active')[0]?.name || 'All loans paid up'}
          </div>
        </div>
      </div>

      {/* Loans Grid / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loans.map(loan => {
          const isPaid = loan.status === 'Paid Off';
          const progressPct = loan.principalAmount > 0
            ? Math.round(((loan.principalAmount - loan.remainingBalance) / loan.principalAmount) * 100)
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

      {/* Pay Installment Modal */}
      {payingLoan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6">
            <button
              onClick={() => setPayingLoan(null)}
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
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Select Fund Source Account to Pay From *
                  </label>
                  <select
                    value={payFundSourceId}
                    onChange={e => setPayFundSourceId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  >
                    {fundSources.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({formatCurrency(s.balance)} available)
                      </option>
                    ))}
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
                  <div className="flex justify-between">
                    <span>Current Loan Balance:</span>
                    <span>{formatCurrency(payingLoan.remainingBalance)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-zinc-800 dark:text-zinc-200">
                    <span>Balance After Payment:</span>
                    <span>{formatCurrency(Math.max(0, payingLoan.remainingBalance - (parseFloat(payAmount) || 0)))}</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setPayingLoan(null)}
                    className="px-4 py-2 font-medium text-zinc-600 dark:text-zinc-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors"
                  >
                    Submit Payment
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
                    onChange={e => setCategory(e.target.value as any)}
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
