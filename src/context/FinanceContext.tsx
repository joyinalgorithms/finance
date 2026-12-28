import React, { createContext, useContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { 
  FundSource, 
  IncomePlan, 
  Expense, 
  WishlistItem, 
  BudgetAllocation,
  BNPLAccount,
  Loan,
  UpcomingDueItem,
  PaymentMethod
} from '../types/finance';

interface FinanceContextType {
  fundSources: FundSource[];
  incomePlans: IncomePlan[];
  currentPeriodKey: string;
  currentIncomePlan: IncomePlan;
  expenses: Expense[];
  wishlist: WishlistItem[];
  bnplAccounts: BNPLAccount[];
  loans: Loan[];
  upcomingDues: UpcomingDueItem[];
  theme: 'light' | 'dark';
  hasCompletedOnboarding: boolean;
  
  // Actions
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  completeOnboarding: (sources: FundSource[]) => void;
  resetOnboarding: () => void;
  setCurrentPeriodKey: (periodKey: string) => void;
  
  // Fund Source Management
  addFundSource: (source: Omit<FundSource, 'id'>) => void;
  updateFundSourceBalance: (id: string, newBalance: number) => void;
  editFundSource: (id: string, updates: Partial<FundSource>) => void;
  deleteFundSource: (id: string) => void;
  
  // Expense Management
  addExpense: (expenseData: Omit<Expense, 'id' | 'createdAt'>) => Expense;
  deleteExpense: (id: string) => void;
  
  // Income & Allocation Planning
  saveIncomePlan: (plan: IncomePlan) => void;
  
  // Wishlist Management
  addWishlistItem: (item: Omit<WishlistItem, 'id' | 'createdAt'>) => void;
  updateWishlistItem: (id: string, updates: Partial<WishlistItem>) => void;
  deleteWishlistItem: (id: string) => void;

  // BNPL Accounts Management
  addBNPLAccount: (account: Omit<BNPLAccount, 'id'>) => void;
  editBNPLAccount: (id: string, updates: Partial<BNPLAccount>) => void;
  deleteBNPLAccount: (id: string) => void;

  // Loans Management
  addLoan: (loan: Omit<Loan, 'id' | 'createdAt'>) => void;
  editLoan: (id: string, updates: Partial<Loan>) => void;
  deleteLoan: (id: string) => void;
  payLoanInstallment: (loanId: string, amount: number, fundSourceId: string) => void;
  
  // Quick prefill helper for Add Expense modal
  pendingExpensePrefill: Partial<Expense> | null;
  setPendingExpensePrefill: (data: Partial<Expense> | null) => void;
  isAddExpenseOpen: boolean;
  setIsAddExpenseOpen: (isOpen: boolean) => void;
  
  // Data reset & export
  resetAllData: () => void;
  exportBackupJson: () => string;
  importBackupJson: (jsonStr: string) => boolean;

  // Real-time computed aggregations
  totalNetWorth: number;
  totalPeriodIncome: number;
  totalPeriodExpenses: number;
  totalPeriodRemaining: number;
  savingsRate: number;
  totalOutstandingLoans: number;
  totalBNPLUsed: number;

  // Emergency Fund Target & Liabilities
  desiredEmergencyFundTarget: number | null;
  setDesiredEmergencyFundTarget: (val: number | null) => void;
  creditLiabilities: number;
  setCreditLiabilities: (val: number) => void;
  debtLiabilities: number;
  setDebtLiabilities: (val: number) => void;
  lentAmount: number;
  setLentAmount: (val: number) => void;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

const STORAGE_KEYS = {
  FUND_SOURCES: 'ft_fund_sources_v4',
  INCOME_PLANS: 'ft_income_plans_v4',
  CURRENT_PERIOD: 'ft_current_period_v4',
  EXPENSES: 'ft_expenses_v4',
  WISHLIST: 'ft_wishlist_v4',
  BNPL_ACCOUNTS: 'ft_bnpl_accounts_v4',
  LOANS: 'ft_loans_v4',
  THEME: 'ft_theme_v3',
  ONBOARDING: 'ft_onboarding_completed_v4',
  EMERGENCY_TARGET: 'ft_emergency_target_v4',
  CREDIT_LIABILITIES: 'ft_credit_liabilities_v4',
  DEBT_LIABILITIES: 'ft_debt_liabilities_v4',
  LENT_AMOUNT: 'ft_lent_amount_v4',
};

const getCurrentPeriodKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

export const FinanceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Theme state
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  // Onboarding state
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.ONBOARDING);
    return saved === 'true';
  });

  // Fund Sources
  const [fundSources, setFundSources] = useState<FundSource[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.FUND_SOURCES);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse fund sources', e);
      }
    }
    return [];
  });

  // Income Plans
  const [incomePlans, setIncomePlans] = useState<IncomePlan[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.INCOME_PLANS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse income plans', e);
      }
    }
    return [];
  });

  // Current Period Key
  const [currentPeriodKey, setCurrentPeriodKeyState] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CURRENT_PERIOD);
    return saved || getCurrentPeriodKey();
  });

  // Desired Emergency Fund Target (null by default -> "No amount chosen yet")
  const [desiredEmergencyFundTarget, setDesiredEmergencyFundTarget] = useState<number | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.EMERGENCY_TARGET);
    return saved ? Number(saved) : null;
  });

  // Credit Liabilities
  const [creditLiabilities, setCreditLiabilities] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.CREDIT_LIABILITIES);
    return saved !== null ? Number(saved) : 0;
  });

  // Debt Liabilities (default ₱0.00)
  const [debtLiabilities, setDebtLiabilities] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.DEBT_LIABILITIES);
    return saved !== null ? Number(saved) : 0;
  });

  // Lent Amount (default ₱0.00)
  const [lentAmount, setLentAmount] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LENT_AMOUNT);
    return saved !== null ? Number(saved) : 0;
  });

  // Expenses
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse expenses', e);
      }
    }
    return [];
  });

  // Wishlist
  const [wishlist, setWishlist] = useState<WishlistItem[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.WISHLIST);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse wishlist', e);
      }
    }
    return [];
  });

  // BNPL Accounts
  const [bnplAccounts, setBnplAccounts] = useState<BNPLAccount[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.BNPL_ACCOUNTS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse BNPL accounts', e);
      }
    }
    return [];
  });

  // Loans
  const [loans, setLoans] = useState<Loan[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LOANS);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse loans', e);
      }
    }
    return [];
  });

  // Global modal state for Add Expense
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [pendingExpensePrefill, setPendingExpensePrefill] = useState<Partial<Expense> | null>(null);

  // Sync theme to HTML class & document attribute
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    }
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }, [theme]);

  // Persist states
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FUND_SOURCES, JSON.stringify(fundSources));
  }, [fundSources]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.INCOME_PLANS, JSON.stringify(incomePlans));
  }, [incomePlans]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WISHLIST, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.BNPL_ACCOUNTS, JSON.stringify(bnplAccounts));
  }, [bnplAccounts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOANS, JSON.stringify(loans));
  }, [loans]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_PERIOD, currentPeriodKey);
  }, [currentPeriodKey]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ONBOARDING, String(hasCompletedOnboarding));
  }, [hasCompletedOnboarding]);

  useEffect(() => {
    if (desiredEmergencyFundTarget !== null) {
      localStorage.setItem(STORAGE_KEYS.EMERGENCY_TARGET, String(desiredEmergencyFundTarget));
    } else {
      localStorage.removeItem(STORAGE_KEYS.EMERGENCY_TARGET);
    }
  }, [desiredEmergencyFundTarget]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CREDIT_LIABILITIES, String(creditLiabilities));
  }, [creditLiabilities]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DEBT_LIABILITIES, String(debtLiabilities));
  }, [debtLiabilities]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LENT_AMOUNT, String(lentAmount));
  }, [lentAmount]);

  const setTheme = (newTheme: 'light' | 'dark') => {
    setThemeState(newTheme);
  };

  const toggleTheme = () => {
    setThemeState(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  const completeOnboarding = (sources: FundSource[]) => {
    setFundSources(sources);
    setHasCompletedOnboarding(true);
  };

  const resetOnboarding = () => {
    setHasCompletedOnboarding(false);
  };

  const setCurrentPeriodKey = (periodKey: string) => {
    setCurrentPeriodKeyState(periodKey);
  };

  // Show an empty current-period plan until the user creates one.
  const currentIncomePlan = useMemo(() => {
    const found = incomePlans.find(p => p.periodKey === currentPeriodKey);
    if (found) return found;

    const [year, month] = currentPeriodKey.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, 1);
    const label = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

    const newPlan: IncomePlan = {
      id: `plan_${currentPeriodKey.replace('-', '_')}`,
      periodKey: currentPeriodKey,
      periodLabel: label,
      salary: 0,
      additionalIncome: 0,
      totalIncome: 0,
      allocations: [],
      updatedAt: '',
    };
    return newPlan;
  }, [incomePlans, currentPeriodKey]);

  // Fund Source Actions
  const addFundSource = (sourceData: Omit<FundSource, 'id'>) => {
    const newSource: FundSource = {
      ...sourceData,
      id: `src_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    };
    setFundSources(prev => [...prev, newSource]);
  };

  const updateFundSourceBalance = (id: string, newBalance: number) => {
    setFundSources(prev =>
      prev.map(src => (src.id === id ? { ...src, balance: Math.max(0, newBalance) } : src))
    );
  };

  const editFundSource = (id: string, updates: Partial<FundSource>) => {
    setFundSources(prev =>
      prev.map(src => (src.id === id ? { ...src, ...updates } : src))
    );
  };

  const deleteFundSource = (id: string) => {
    setFundSources(prev => prev.filter(src => src.id !== id));
  };

  // Add Expense
  const addExpense = (expenseData: Omit<Expense, 'id' | 'createdAt'>): Expense => {
    const newId = `exp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const createdAt = new Date().toISOString();
    const newExpense: Expense = {
      ...expenseData,
      id: newId,
      createdAt,
    };

    // If cash / debit: deduct immediately from fund source
    if (expenseData.paymentMethod === 'cash') {
      setFundSources(prev =>
        prev.map(src => {
          if (src.id === expenseData.fundSourceId) {
            return {
              ...src,
              balance: Math.max(0, src.balance - expenseData.amount),
            };
          }
          return src;
        })
      );
    }

    // If BNPL: track on BNPL account used amount
    if (expenseData.paymentMethod === 'bnpl' && expenseData.bnplDetails) {
      setBnplAccounts(prev =>
        prev.map(acc => {
          if (acc.id === expenseData.bnplDetails?.bnplAccountId) {
            const newUsed = acc.usedAmount + expenseData.amount;
            return {
              ...acc,
              usedAmount: newUsed,
              availableLimit: Math.max(0, acc.creditLimit - newUsed),
            };
          }
          return acc;
        })
      );
    }

    // Add to expenses list
    setExpenses(prev => [newExpense, ...prev]);

    // Update spent amount on current period's allocation
    setIncomePlans(prev => {
      return prev.map(plan => {
        if (plan.periodKey === currentPeriodKey) {
          const updatedAllocations = plan.allocations.map(alloc => {
            if (alloc.id === expenseData.allocationId || alloc.name === expenseData.allocationName) {
              return {
                ...alloc,
                spentAmount: alloc.spentAmount + expenseData.amount,
              };
            }
            return alloc;
          });
          return {
            ...plan,
            allocations: updatedAllocations,
            updatedAt: new Date().toISOString(),
          };
        }
        return plan;
      });
    });

    // If linked to a wishlist item, mark it as 'Purchased'
    if (expenseData.linkedWishlistId) {
      setWishlist(prev =>
        prev.map(item =>
          item.id === expenseData.linkedWishlistId ? { ...item, status: 'Purchased' } : item
        )
      );
    }

    return newExpense;
  };

  // Delete Expense
  const deleteExpense = (id: string) => {
    const expenseToDelete = expenses.find(e => e.id === id);
    if (!expenseToDelete) return;

    // Refund fund source if it was cash/debit
    if (expenseToDelete.paymentMethod === 'cash') {
      setFundSources(prev =>
        prev.map(src => {
          if (src.id === expenseToDelete.fundSourceId) {
            return {
              ...src,
              balance: src.balance + expenseToDelete.amount,
            };
          }
          return src;
        })
      );
    }

    // Revert BNPL usage if it was BNPL
    if (expenseToDelete.paymentMethod === 'bnpl' && expenseToDelete.bnplDetails) {
      setBnplAccounts(prev =>
        prev.map(acc => {
          if (acc.id === expenseToDelete.bnplDetails?.bnplAccountId) {
            const newUsed = Math.max(0, acc.usedAmount - expenseToDelete.amount);
            return {
              ...acc,
              usedAmount: newUsed,
              availableLimit: acc.creditLimit - newUsed,
            };
          }
          return acc;
        })
      );
    }

    // Decrement allocation spentAmount
    setIncomePlans(prev =>
      prev.map(plan => {
        const updatedAllocations = plan.allocations.map(alloc => {
          if (alloc.id === expenseToDelete.allocationId || alloc.name === expenseToDelete.allocationName) {
            return {
              ...alloc,
              spentAmount: Math.max(0, alloc.spentAmount - expenseToDelete.amount),
            };
          }
          return alloc;
        });
        return {
          ...plan,
          allocations: updatedAllocations,
        };
      })
    );

    setExpenses(prev => prev.filter(e => e.id !== id));
  };

  // Save Income Plan
  const saveIncomePlan = (updatedPlan: IncomePlan) => {
    setIncomePlans(prev => {
      const index = prev.findIndex(p => p.periodKey === updatedPlan.periodKey);
      if (index >= 0) {
        const copy = [...prev];
        copy[index] = updatedPlan;
        return copy;
      }
      return [updatedPlan, ...prev];
    });
  };

  // Wishlist Actions
  const addWishlistItem = (itemData: Omit<WishlistItem, 'id' | 'createdAt'>) => {
    const newItem: WishlistItem = {
      ...itemData,
      id: `wish_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setWishlist(prev => [newItem, ...prev]);
  };

  const updateWishlistItem = (id: string, updates: Partial<WishlistItem>) => {
    setWishlist(prev =>
      prev.map(item => (item.id === id ? { ...item, ...updates } : item))
    );
  };

  const deleteWishlistItem = (id: string) => {
    setWishlist(prev => prev.filter(item => item.id !== id));
  };

  // BNPL Actions
  const addBNPLAccount = (accountData: Omit<BNPLAccount, 'id'>) => {
    const newAcc: BNPLAccount = {
      ...accountData,
      id: `bnpl_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
    };
    setBnplAccounts(prev => [...prev, newAcc]);
  };

  const editBNPLAccount = (id: string, updates: Partial<BNPLAccount>) => {
    setBnplAccounts(prev =>
      prev.map(acc => (acc.id === id ? { ...acc, ...updates } : acc))
    );
  };

  const deleteBNPLAccount = (id: string) => {
    setBnplAccounts(prev => prev.filter(acc => acc.id !== id));
  };

  // Loans Actions
  const addLoan = (loanData: Omit<Loan, 'id' | 'createdAt'>) => {
    const newLoan: Loan = {
      ...loanData,
      id: `loan_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setLoans(prev => [newLoan, ...prev]);
  };

  const editLoan = (id: string, updates: Partial<Loan>) => {
    setLoans(prev =>
      prev.map(l => (l.id === id ? { ...l, ...updates } : l))
    );
  };

  const deleteLoan = (id: string) => {
    setLoans(prev => prev.filter(l => l.id !== id));
  };

  // Pay Loan Installment
  const payLoanInstallment = (loanId: string, amount: number, fundSourceId: string) => {
    const loan = loans.find(l => l.id === loanId);
    const source = fundSources.find(s => s.id === fundSourceId);
    if (!loan || !source) return;

    // Deduct from fund source
    updateFundSourceBalance(fundSourceId, source.balance - amount);

    // Advance next due date by 1 month
    const [year, month, day] = loan.nextDueDate.split('-').map(Number);
    const nextDateObj = new Date(year, month, day); // month is already +1 in zero-indexed
    const nextDueDateStr = nextDateObj.toISOString().split('T')[0];

    const newRemainingBalance = Math.max(0, loan.remainingBalance - amount);
    const newRemainingMonths = Math.max(0, loan.remainingMonths - 1);
    const newStatus = newRemainingBalance === 0 ? 'Paid Off' : 'Active';

    // Update loan
    setLoans(prev =>
      prev.map(l => {
        if (l.id === loanId) {
          return {
            ...l,
            remainingBalance: newRemainingBalance,
            remainingMonths: newRemainingMonths,
            nextDueDate: nextDueDateStr,
            status: newStatus,
          };
        }
        return l;
      })
    );

    // Record as expense transaction
    addExpense({
      itemName: `${loan.name} Monthly Payment`,
      amount,
      category: 'Loan & Debt Repayment',
      date: new Date().toISOString().split('T')[0],
      fundSourceId,
      fundSourceName: source.name,
      paymentMethod: 'cash',
      allocationId: currentIncomePlan.allocations[0]?.id || 'alloc_loan',
      allocationName: currentIncomePlan.allocations[0]?.name || 'Living Essentials',
      notes: `Loan payment for ${loan.lender}. Remaining: ₱${newRemainingBalance.toLocaleString()}`,
    });
  };

  // Aggregate Upcoming Dues from Loans & BNPL purchases
  const upcomingDues = useMemo<UpcomingDueItem[]>(() => {
    const today = new Date();
    const items: UpcomingDueItem[] = [];

    // 1. From Active Loans
    loans
      .filter(l => l.status === 'Active')
      .forEach(loan => {
        const dueDateObj = new Date(`${loan.nextDueDate}T00:00:00Z`);
        const diffTime = dueDateObj.getTime() - today.getTime();
        const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        items.push({
          id: `due_loan_${loan.id}`,
          title: loan.name,
          type: 'loan',
          provider: loan.lender,
          amount: loan.monthlyPayment,
          dueDate: loan.nextDueDate,
          daysLeft,
          referenceId: loan.id,
        });
      });

    // 2. From Active BNPL Purchases
    expenses
      .filter(e => e.paymentMethod === 'bnpl' && e.bnplDetails)
      .forEach(exp => {
        const details = exp.bnplDetails!;
        const dueDateObj = new Date(`${details.firstDueDate}T00:00:00Z`);
        const diffTime = dueDateObj.getTime() - today.getTime();
        const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        items.push({
          id: `due_bnpl_${exp.id}`,
          title: exp.itemName,
          type: 'bnpl',
          provider: details.providerName,
          amount: Math.round(details.monthlyPayment),
          dueDate: details.firstDueDate,
          daysLeft,
          referenceId: exp.id,
        });
      });

    // Sort ascending by dueDate
    return items.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [loans, expenses]);

  // Reset all financial data.
  const resetAllData = () => {
    setFundSources([]);
    setIncomePlans([]);
    setExpenses([]);
    setWishlist([]);
    setBnplAccounts([]);
    setLoans([]);
    setCurrentPeriodKeyState(getCurrentPeriodKey());
    setDesiredEmergencyFundTarget(null);
    setCreditLiabilities(0);
    setDebtLiabilities(0);
    setLentAmount(0);
    setHasCompletedOnboarding(false);
  };

  // Export JSON
  const exportBackupJson = () => {
    const backupData = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      fundSources,
      incomePlans,
      expenses,
      wishlist,
      bnplAccounts,
      loans,
      currentPeriodKey,
    };
    return JSON.stringify(backupData, null, 2);
  };

  // Import JSON
  const importBackupJson = (jsonStr: string): boolean => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.fundSources && Array.isArray(data.fundSources)) setFundSources(data.fundSources);
      if (data.incomePlans && Array.isArray(data.incomePlans)) setIncomePlans(data.incomePlans);
      if (data.expenses && Array.isArray(data.expenses)) setExpenses(data.expenses);
      if (data.wishlist && Array.isArray(data.wishlist)) setWishlist(data.wishlist);
      if (data.bnplAccounts && Array.isArray(data.bnplAccounts)) setBnplAccounts(data.bnplAccounts);
      if (data.loans && Array.isArray(data.loans)) setLoans(data.loans);
      if (data.currentPeriodKey) setCurrentPeriodKeyState(data.currentPeriodKey);
      return true;
    } catch (err) {
      console.error('Import failed', err);
      return false;
    }
  };

  // Computed Aggregates
  const totalNetWorth = useMemo(() => {
    return fundSources.reduce((sum, src) => sum + (src.balance || 0), 0);
  }, [fundSources]);

  const totalPeriodIncome = useMemo(() => {
    return currentIncomePlan.totalIncome || (currentIncomePlan.salary + currentIncomePlan.additionalIncome);
  }, [currentIncomePlan]);

  const totalPeriodExpenses = useMemo(() => {
    return expenses
      .filter(exp => exp.date.startsWith(currentPeriodKey))
      .reduce((sum, exp) => sum + exp.amount, 0);
  }, [expenses, currentPeriodKey]);

  const totalPeriodRemaining = useMemo(() => {
    return totalPeriodIncome - totalPeriodExpenses;
  }, [totalPeriodIncome, totalPeriodExpenses]);

  const savingsRate = useMemo(() => {
    if (totalPeriodIncome <= 0) return 0;
    const netSavings = totalPeriodIncome - totalPeriodExpenses;
    return Math.round((netSavings / totalPeriodIncome) * 100);
  }, [totalPeriodIncome, totalPeriodExpenses]);

  const totalOutstandingLoans = useMemo(() => {
    return loans
      .filter(l => l.status === 'Active')
      .reduce((sum, l) => sum + l.remainingBalance, 0);
  }, [loans]);

  const totalBNPLUsed = useMemo(() => {
    return bnplAccounts.reduce((sum, b) => sum + b.usedAmount, 0);
  }, [bnplAccounts]);

  return (
    <FinanceContext.Provider
      value={{
        fundSources,
        incomePlans,
        currentPeriodKey,
        currentIncomePlan,
        expenses,
        wishlist,
        bnplAccounts,
        loans,
        upcomingDues,
        theme,
        hasCompletedOnboarding,
        setTheme,
        toggleTheme,
        completeOnboarding,
        resetOnboarding,
        setCurrentPeriodKey,
        addFundSource,
        updateFundSourceBalance,
        editFundSource,
        deleteFundSource,
        addExpense,
        deleteExpense,
        saveIncomePlan,
        addWishlistItem,
        updateWishlistItem,
        deleteWishlistItem,
        addBNPLAccount,
        editBNPLAccount,
        deleteBNPLAccount,
        addLoan,
        editLoan,
        deleteLoan,
        payLoanInstallment,
        pendingExpensePrefill,
        setPendingExpensePrefill,
        isAddExpenseOpen,
        setIsAddExpenseOpen,
        resetAllData,
        exportBackupJson,
        importBackupJson,
        totalNetWorth,
        totalPeriodIncome,
        totalPeriodExpenses,
        totalPeriodRemaining,
        savingsRate,
        totalOutstandingLoans,
        totalBNPLUsed,
        desiredEmergencyFundTarget,
        setDesiredEmergencyFundTarget,
        creditLiabilities,
        setCreditLiabilities,
        debtLiabilities,
        setDebtLiabilities,
        lentAmount,
        setLentAmount,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => {
  const context = useContext(FinanceContext);
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider');
  }
  return context;
};
