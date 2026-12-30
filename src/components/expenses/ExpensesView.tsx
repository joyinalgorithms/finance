import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Search, 
  Filter, 
  Plus, 
  Trash2, 
  CreditCard, 
  Banknote, 
  ShoppingBag,
  ChevronLeft, 
  ChevronRight,
  ArrowUpDown,
  Download
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { ExpenseCategory } from '../../types/finance';
import { ConfirmModal } from '../common/ConfirmModal';
import { addMoney } from '../../utils/financeMath';

export const ExpensesView: React.FC = () => {
  const {
    expenses,
    deleteExpense,
    fundSources,
    setIsAddExpenseOpen,
    setPendingExpensePrefill,
  } = useFinance();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedFundSource, setSelectedFundSource] = useState<string>('all');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteError, setDeleteError] = useState('');
  const deleteInProgress = useRef(false);
  const itemsPerPage = 8;

  // Deletion modal state
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Categories list
  const categories: ExpenseCategory[] = [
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
    'Other',
  ];

  // Filtered & Searched expenses
  const filteredExpenses = useMemo(() => {
    return expenses.filter(exp => {
      const matchesSearch =
        exp.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.fundSourceName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.allocationName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (exp.notes && exp.notes.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCat = selectedCategory === 'all' || exp.category === selectedCategory;
      const matchesSource = selectedFundSource === 'all' || exp.fundSourceId === selectedFundSource;
      const matchesPayment = selectedPaymentMethod === 'all' || exp.paymentMethod === selectedPaymentMethod;

      return matchesSearch && matchesCat && matchesSource && matchesPayment;
    });
  }, [expenses, searchQuery, selectedCategory, selectedFundSource, selectedPaymentMethod]);

  const totalFilteredAmount = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => addMoney(sum, e.amount), 0);
  }, [filteredExpenses]);

  // Pagination
  const totalPages = Math.ceil(filteredExpenses.length / itemsPerPage) || 1;
  const paginatedExpenses = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredExpenses.slice(start, start + itemsPerPage);
  }, [filteredExpenses, currentPage]);

  const handleConfirmDelete = () => {
    if (deleteInProgress.current) return;
    if (deleteId) {
      deleteInProgress.current = true;
      try {
        deleteExpense(deleteId);
        setDeleteId(null);
        setDeleteError('');
      } catch (cause) {
        setDeleteId(null);
        setDeleteError(cause instanceof Error ? cause.message : 'Unable to delete this expense.');
      }
    }
  };

  useEffect(() => {
    if (deleteId === null) deleteInProgress.current = false;
  }, [deleteId]);

  return (
    <div className="space-y-6 pb-16">
      {/* View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
            Transaction Ledger & History
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Expenses
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Track all daily outflows, payment methods (cash/credit), and allocation envelope distributions.
          </p>
        </div>

        <button
          onClick={() => {
            setPendingExpensePrefill(null);
            setIsAddExpenseOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>
      </div>

      {deleteError && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
          {deleteError}
        </p>
      )}

      {/* Filter & Search Bar */}
      <div className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Search */}
          <div className="relative w-full md:flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Search expenses by item, account, or note..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
            />
          </div>

          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={e => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full md:w-44 py-1.5 px-2.5 text-xs bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
          >
            <option value="all">All Categories</option>
            {categories.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Fund Source Filter */}
          <select
            value={selectedFundSource}
            onChange={e => {
              setSelectedFundSource(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full md:w-40 py-1.5 px-2.5 text-xs bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
          >
            <option value="all">All Fund Sources</option>
            {fundSources.map(fs => (
              <option key={fs.id} value={fs.id}>
                {fs.name}
              </option>
            ))}
          </select>

          {/* Cash / Credit / BNPL Filter */}
          <select
            value={selectedPaymentMethod}
            onChange={e => {
              setSelectedPaymentMethod(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full md:w-40 py-1.5 px-2.5 text-xs bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
          >
            <option value="all">All Payment Methods</option>
            <option value="cash">Cash / Debit Only</option>
            <option value="credit">Credit Card Only</option>
            <option value="bnpl">Pay Later (BNPL) Only</option>
          </select>
        </div>

        {/* Ledger Summary Stats */}
        <div className="flex items-center justify-between text-xs text-zinc-500 pt-2 border-t border-zinc-100 dark:border-zinc-800 font-mono tabular-nums">
          <span>
            Showing {filteredExpenses.length} transaction{filteredExpenses.length === 1 ? '' : 's'}
          </span>
          <span>
            Total: <strong className="text-zinc-900 dark:text-zinc-100">{formatCurrency(totalFilteredAmount)}</strong>
          </span>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 font-medium">
              <tr>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Item & Notes</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Fund Source</th>
                <th className="py-3 px-4">Allocation Bucket</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {paginatedExpenses.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-zinc-400">
                    No matching transactions found.
                  </td>
                </tr>
              ) : (
                paginatedExpenses.map(exp => (
                  <tr
                    key={exp.id}
                    className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-zinc-500 whitespace-nowrap">
                      {formatDate(exp.date)}
                    </td>
                    <td className="py-3 px-4 font-medium text-zinc-900 dark:text-zinc-100 max-w-xs">
                      <div className="truncate font-semibold">{exp.itemName}</div>
                      {exp.notes && (
                        <div className="text-[11px] text-zinc-400 truncate">{exp.notes}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                      {exp.category}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">
                        {exp.fundSourceName}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="text-[#7592C4] dark:text-[#92A8D1] font-medium">
                        {exp.allocationName}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {exp.paymentMethod === 'credit' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 px-1.5 py-0.5 rounded">
                          <CreditCard className="w-3 h-3" />
                          Credit Card
                        </span>
                      ) : exp.paymentMethod === 'bnpl' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 px-1.5 py-0.5 rounded">
                          <ShoppingBag className="w-3 h-3" />
                          {exp.bnplDetails?.providerName || 'BNPL'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono uppercase text-zinc-500">
                          <Banknote className="w-3 h-3" />
                          Cash
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                      -{formatCurrency(exp.amount)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDeleteId(exp.id)}
                        disabled={(exp.bnplDetails?.installmentsPaid || exp.bnplDetails?.payments?.length || 0) > 0}
                        className="p-1.5 text-zinc-400 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:text-zinc-400 dark:hover:text-red-400 transition-colors"
                        title={(exp.bnplDetails?.installmentsPaid || exp.bnplDetails?.payments?.length || 0) > 0
                          ? 'BNPL plans with recorded payments cannot be deleted'
                          : 'Delete expense and refund balance'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="px-4 py-3 bg-zinc-50 dark:bg-zinc-800/40 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs">
            <span className="text-zinc-500 font-mono">
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 disabled:opacity-30 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 disabled:opacity-30 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteId !== null}
        title="Delete Expense Record"
        message="Deleting this expense will automatically restore and refund the deducted amount back into the associated fund source and budget allocation."
        confirmLabel="Delete & Refund"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};
