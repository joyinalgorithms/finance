import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  ShoppingCart, 
  ExternalLink, 
  ChevronLeft, 
  ChevronRight,
  Sparkles,
  CheckCircle2,
  Clock,
  Archive,
  X
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { WishlistItem, ExpenseCategory, WishlistStatus, WishlistPriority } from '../../types/finance';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { ConfirmModal } from '../common/ConfirmModal';
import { addMoney, roundMoney } from '../../utils/financeMath';

const CATEGORIES: ExpenseCategory[] = [
  'Shopping & Goods',
  'Education & Learning',
  'Health & Wellness',
  'Family Contribution',
  'Food & Dining',
  'Bills & Utilities',
  'Housing & Rent',
  'Transportation',
  'Groceries',
  'Entertainment',
  'Savings & Investments',
  'Other',
];

export const WishlistView: React.FC = () => {
  const {
    wishlist,
    addWishlistItem,
    updateWishlistItem,
    deleteWishlistItem,
    setIsAddExpenseOpen,
    setPendingExpensePrefill,
  } = useFinance();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Add/Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<WishlistItem | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<ExpenseCategory>('Shopping & Goods');
  const [formPrice, setFormPrice] = useState('');
  const [formStatus, setFormStatus] = useState<WishlistStatus>('Planning');
  const [formPriority, setFormPriority] = useState<WishlistPriority>('Medium');
  const [formDate, setFormDate] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Delete modal state
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormCategory('Shopping & Goods');
    setFormPrice('');
    setFormStatus('Planning');
    setFormPriority('Medium');
    setFormDate('');
    setFormNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: WishlistItem) => {
    setEditingItem(item);
    setFormName(item.itemName);
    setFormCategory(item.category);
    setFormPrice(String(item.estimatedPrice));
    setFormStatus(item.status);
    setFormPriority(item.priority);
    setFormDate(item.targetDate || '');
    setFormNotes(item.notes || '');
    setIsModalOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    const priceNum = roundMoney(parseFloat(formPrice) || 0);

    if (editingItem) {
      updateWishlistItem(editingItem.id, {
        itemName: formName.trim(),
        category: formCategory,
        estimatedPrice: priceNum,
        status: formStatus,
        priority: formPriority,
        targetDate: formDate || undefined,
        notes: formNotes.trim() || undefined,
      });
    } else {
      addWishlistItem({
        itemName: formName.trim(),
        category: formCategory,
        estimatedPrice: priceNum,
        status: formStatus,
        priority: formPriority,
        targetDate: formDate || undefined,
        notes: formNotes.trim() || undefined,
      });
    }

    setIsModalOpen(false);
  };

  const handleConvertToExpense = (item: WishlistItem) => {
    setPendingExpensePrefill({
      itemName: item.itemName,
      amount: item.estimatedPrice,
      category: item.category,
      linkedWishlistId: item.id,
      notes: `Wishlist purchase: ${item.notes || ''}`,
    });
    setIsAddExpenseOpen(true);
  };

  // Filter & Search
  const filteredWishlist = useMemo(() => {
    return wishlist.filter(item => {
      const matchesSearch =
        item.itemName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.notes && item.notes.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesCat = categoryFilter === 'all' || item.category === categoryFilter;

      return matchesSearch && matchesStatus && matchesCat;
    });
  }, [wishlist, searchQuery, statusFilter, categoryFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredWishlist.length / itemsPerPage) || 1;
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredWishlist.slice(start, start + itemsPerPage);
  }, [filteredWishlist, currentPage]);

  // Aggregate stats
  const totalValue = wishlist.reduce(
    (sum, item) => addMoney(sum, item.status !== 'Purchased' ? item.estimatedPrice : 0),
    0,
  );
  const savedForCount = wishlist.filter(w => w.status === 'Saved For').length;
  const highPriorityCount = wishlist.filter(w => w.priority === 'High' && w.status !== 'Purchased').length;

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">
            Goal & Acquisition Planner
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
            Wishlist
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            Catalogue items you plan to buy. All wishlist items automatically sync to the "Add Expense" dropdown.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Wishlist Item</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <div className="text-xs text-zinc-500">Total Unfulfilled Value</div>
          <div className="text-xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
            {formatCurrency(totalValue)}
          </div>
          <div className="text-xs text-zinc-400 mt-0.5">
            {wishlist.filter(w => w.status !== 'Purchased').length} pending items
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <div className="text-xs text-zinc-500">Ready & Saved For</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#7592C4] dark:text-[#92A8D1] mt-1">
            {savedForCount} items
          </div>
          <div className="text-xs text-zinc-400 mt-0.5">Funded via Short Term Goals</div>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <div className="text-xs text-zinc-500">High Priority Next In Line</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#D98282] dark:text-[#F7CAC9] mt-1">
            {highPriorityCount} items
          </div>
          <div className="text-xs text-zinc-400 mt-0.5">Immediate savings target</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Search wishlist items or notes..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full sm:w-40 py-1.5 px-2.5 text-xs bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
          >
            <option value="all">All Statuses</option>
            <option value="Planning">Planning</option>
            <option value="Saved For">Saved For</option>
            <option value="Purchased">Purchased</option>
            <option value="Postponed">Postponed</option>
          </select>

          <select
            value={categoryFilter}
            onChange={e => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full sm:w-44 py-1.5 px-2.5 text-xs bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Wishlist Table */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 dark:bg-zinc-800/60 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 font-medium">
              <tr>
                <th className="py-3 px-4">Item Name & Notes</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Target Date</th>
                <th className="py-3 px-4 text-right">Est. Price</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-zinc-400">
                    No wishlist items found. Click "Add Wishlist Item" to list what you wish to buy!
                  </td>
                </tr>
              ) : (
                paginatedItems.map(item => {
                  const isPurchased = item.status === 'Purchased';

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-medium text-zinc-900 dark:text-zinc-100 max-w-xs">
                        <div className={`truncate font-semibold ${isPurchased ? 'line-through text-zinc-400' : ''}`}>
                          {item.itemName}
                        </div>
                        {item.notes && (
                          <div className="text-[11px] text-zinc-400 truncate">{item.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-[11px] font-mono font-medium ${
                          item.priority === 'High'
                            ? 'text-red-600 dark:text-red-400'
                            : item.priority === 'Medium'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-zinc-500'
                        }`}>
                          {item.priority}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`text-[11px] font-mono ${
                          item.status === 'Purchased'
                            ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                            : item.status === 'Saved For'
                            ? 'text-[#7592C4] dark:text-[#92A8D1] font-medium'
                            : 'text-zinc-500'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-500 whitespace-nowrap">
                        {item.targetDate ? formatDate(item.targetDate) : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                        {formatCurrency(item.estimatedPrice)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          {!isPurchased && (
                            <button
                              type="button"
                              onClick={() => handleConvertToExpense(item)}
                              title="Purchase now (Converts to Add Expense)"
                              className="px-2 py-1 text-[11px] font-medium text-zinc-800 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 rounded transition-colors flex items-center gap-1"
                            >
                              <ShoppingCart className="w-3 h-3" />
                              <span>Buy</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="p-1.5 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 transition-colors"
                            title="Edit wishlist item"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTargetId(item.id)}
                            className="p-1.5 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                            title="Delete wishlist item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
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

      {/* Add / Edit Wishlist Item Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs">
          <div className="relative w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6 overflow-hidden">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-4">
              {editingItem ? 'Edit Wishlist Item' : 'Add to Wishlist'}
            </h3>

            <form onSubmit={handleSaveItem} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Item Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sony Noise Cancelling Headphones"
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Estimated Price (₱) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400">₱</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      required
                      placeholder="0.00"
                      value={formPrice}
                      onChange={e => setFormPrice(e.target.value.replace(/[^0-9.]/g, ''))}
                      className="w-full pl-6 pr-2.5 py-2 font-mono tabular-nums text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Category *
                  </label>
                  <select
                    value={formCategory}
                    onChange={e => setFormCategory(e.target.value as ExpenseCategory)}
                    className="w-full px-2.5 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  >
                    {CATEGORIES.map(c => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Status
                  </label>
                  <select
                    value={formStatus}
                    onChange={e => setFormStatus(e.target.value as WishlistStatus)}
                    className="w-full px-2 py-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  >
                    <option value="Planning">Planning</option>
                    <option value="Saved For">Saved For</option>
                    <option value="Purchased">Purchased</option>
                    <option value="Postponed">Postponed</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={formPriority}
                    onChange={e => setFormPriority(e.target.value as WishlistPriority)}
                    className="w-full px-2 py-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={e => setFormDate(e.target.value)}
                    className="w-full px-2 py-2 text-xs bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Notes / Specs
                </label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={e => setFormNotes(e.target.value)}
                  placeholder="e.g. Model number, preferred color, sale discount dates"
                  className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-lg text-zinc-900 dark:text-zinc-100 focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-semibold text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-100 rounded-lg transition-colors"
                >
                  {editingItem ? 'Update Item' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteTargetId !== null}
        title="Remove Wishlist Item"
        message="Are you sure you want to delete this wishlist item? This action will permanently remove it from your wish list."
        confirmLabel="Delete Item"
        onConfirm={() => {
          if (deleteTargetId) {
            deleteWishlistItem(deleteTargetId);
            setDeleteTargetId(null);
          }
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
