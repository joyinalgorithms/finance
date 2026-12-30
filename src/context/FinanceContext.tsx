import React, { createContext, useContext, useState, useEffect, useMemo, useRef, ReactNode } from 'react';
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
import {
  addMoney,
  addMonthsToDateKey,
  calculateLoanPayment,
  calculateBNPLInstallmentAmount,
  daysBetweenDateKeys,
  getLocalDateKey,
  isValidDateKey,
  roundMoney,
} from '../utils/financeMath';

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
  isFinanceDataLoading: boolean;
  financeDataError: string | null;
  financeDataSaveError: string | null;
  retryFinanceData: () => void;
  flushFinanceData: () => Promise<void>;
  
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
  transferFunds: (fromId: string, toId: string, amount: number) => void;
  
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
  payBNPLInstallment: (expenseId: string, fundSourceId: string) => void;
  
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
  totalPeriodSaved: number;
  totalPeriodRemaining: number;
  savingsRate: number;
  totalOutstandingLoans: number;
  totalBNPLUsed: number;
  totalCreditCardBalance: number;

  // Emergency Fund Target & Liabilities
  desiredEmergencyFundTarget: number | null;
  emergencyFundSourceId: string | null;
  setEmergencyFundSourceId: (id: string | null) => void;
  setDesiredEmergencyFundTarget: (val: number | null) => void;
  creditLiabilities: number;
  setCreditLiabilities: (val: number) => void;
  debtLiabilities: number;
  setDebtLiabilities: (val: number) => void;
  lentAmount: number;
  setLentAmount: (val: number) => void;
}

const FinanceContext = createContext<FinanceContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'ft_theme_v3';

interface PersistedFinanceData {
  fundSources: FundSource[];
  incomePlans: IncomePlan[];
  currentPeriodKey: string;
  expenses: Expense[];
  wishlist: WishlistItem[];
  bnplAccounts: BNPLAccount[];
  loans: Loan[];
  hasCompletedOnboarding: boolean;
  desiredEmergencyFundTarget: number | null;
  emergencyFundSourceId: string | null;
  creditLiabilities: number;
  debtLiabilities: number;
  lentAmount: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? value as T[] : [];
}

function asNumber(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

const getCurrentPeriodKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

export const FinanceProvider: React.FC<{ children: ReactNode; userId: string }> = ({ children, userId }) => {
  // Theme state
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [fundSources, setFundSources] = useState<FundSource[]>([]);
  const [incomePlans, setIncomePlans] = useState<IncomePlan[]>([]);
  const [currentPeriodKey, setCurrentPeriodKeyState] = useState(getCurrentPeriodKey);
  const [desiredEmergencyFundTarget, setDesiredEmergencyFundTarget] = useState<number | null>(null);
  const [emergencyFundSourceId, setEmergencyFundSourceId] = useState<string | null>(null);
  const [creditLiabilities, setCreditLiabilities] = useState(0);
  const [debtLiabilities, setDebtLiabilities] = useState(0);
  const [lentAmount, setLentAmount] = useState(0);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [bnplAccounts, setBnplAccounts] = useState<BNPLAccount[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [isFinanceDataLoading, setIsFinanceDataLoading] = useState(true);
  const [financeDataError, setFinanceDataError] = useState<string | null>(null);
  const [financeDataSaveError, setFinanceDataSaveError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const saveRevision = useRef(0);

  // Global modal state for Add Expense
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [pendingExpensePrefill, setPendingExpensePrefill] = useState<Partial<Expense> | null>(null);

  const financeDataSnapshot = useMemo<PersistedFinanceData>(() => ({
    fundSources,
    incomePlans,
    currentPeriodKey,
    expenses,
    wishlist,
    bnplAccounts,
    loans,
    hasCompletedOnboarding,
    desiredEmergencyFundTarget,
    emergencyFundSourceId,
    creditLiabilities,
    debtLiabilities,
    lentAmount,
  }), [
    fundSources,
    incomePlans,
    currentPeriodKey,
    expenses,
    wishlist,
    bnplAccounts,
    loans,
    hasCompletedOnboarding,
    desiredEmergencyFundTarget,
    emergencyFundSourceId,
    creditLiabilities,
    debtLiabilities,
    lentAmount,
  ]);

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
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const controller = new AbortController();
    setIsFinanceDataLoading(true);
    setFinanceDataError(null);
    setFinanceDataSaveError(null);

    fetch('/api/finance-data', { credentials: 'same-origin', signal: controller.signal })
      .then(async response => {
        const result = await response.json() as { data?: unknown; error?: string };
        if (!response.ok) {
          throw new Error(result.error || 'Unable to load your finance data.');
        }

        if (result.data !== null && result.data !== undefined) {
          if (!isRecord(result.data)) throw new Error('The saved finance data is invalid.');
          const data = result.data as Partial<PersistedFinanceData>;
          setFundSources(asArray<FundSource>(data.fundSources));
          setIncomePlans(asArray<IncomePlan>(data.incomePlans));
          setCurrentPeriodKeyState(
            typeof data.currentPeriodKey === 'string' ? data.currentPeriodKey : getCurrentPeriodKey(),
          );
          setExpenses(asArray<Expense>(data.expenses));
          setWishlist(asArray<WishlistItem>(data.wishlist));
          setBnplAccounts(asArray<BNPLAccount>(data.bnplAccounts));
          setLoans(asArray<Loan>(data.loans));
          setHasCompletedOnboarding(data.hasCompletedOnboarding === true);
          setDesiredEmergencyFundTarget(
            typeof data.desiredEmergencyFundTarget === 'number' &&
              Number.isFinite(data.desiredEmergencyFundTarget)
              ? data.desiredEmergencyFundTarget
              : null,
          );
          setEmergencyFundSourceId(
            typeof data.emergencyFundSourceId === 'string' ? data.emergencyFundSourceId : null,
          );
          setCreditLiabilities(asNumber(data.creditLiabilities, 0));
          setDebtLiabilities(asNumber(data.debtLiabilities, 0));
          setLentAmount(asNumber(data.lentAmount, 0));
        }

        setIsFinanceDataLoading(false);
      })
      .catch(cause => {
        if (controller.signal.aborted) return;
        setFinanceDataError(
          cause instanceof Error ? cause.message : 'Unable to load your finance data.',
        );
        setIsFinanceDataLoading(false);
      });

    return () => controller.abort();
  }, [userId, loadAttempt]);

  useEffect(() => {
    if (isFinanceDataLoading || financeDataError) return;

    const revision = ++saveRevision.current;
    const timeout = window.setTimeout(() => {
      saveQueue.current = saveQueue.current
        .catch(() => undefined)
        .then(async () => {
          if (revision !== saveRevision.current) return;
          const response = await fetch('/api/finance-data', {
            method: 'PUT',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: financeDataSnapshot }),
          });
          if (!response.ok) {
            throw new Error(`Unable to save finance data (HTTP ${response.status}).`);
          }
          if (revision === saveRevision.current) setFinanceDataSaveError(null);
        })
        .catch(cause => {
          if (revision === saveRevision.current) {
            setFinanceDataSaveError(
              cause instanceof Error ? cause.message : 'Unable to save finance data.',
            );
          }
        });
    }, 350);

    return () => window.clearTimeout(timeout);
  }, [
    isFinanceDataLoading,
    financeDataError,
    financeDataSnapshot,
  ]);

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

  const retryFinanceData = () => {
    setLoadAttempt(value => value + 1);
  };

  const flushFinanceData = async () => {
    if (isFinanceDataLoading || financeDataError) {
      throw new Error('Finance data is not ready to save.');
    }

    const revision = ++saveRevision.current;
    const queuedSave = saveQueue.current
      .catch(() => undefined)
      .then(async () => {
        const response = await fetch('/api/finance-data', {
          method: 'PUT',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: financeDataSnapshot }),
        });
        if (!response.ok) {
          throw new Error(`Unable to save finance data (HTTP ${response.status}).`);
        }
        if (revision === saveRevision.current) setFinanceDataSaveError(null);
      });

    saveQueue.current = queuedSave;
    try {
      await queuedSave;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Unable to save finance data.';
      setFinanceDataSaveError(message);
      throw new Error(message);
    }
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
    const balance = roundMoney(sourceData.balance);
    const creditLimit = sourceData.creditLimit === undefined
      ? undefined
      : roundMoney(sourceData.creditLimit);
    if (!Number.isFinite(balance) || balance < 0) {
      throw new Error('Enter a valid, non-negative account balance.');
    }
    if (sourceData.type === 'credit_card') {
      if (!Number.isFinite(creditLimit) || (creditLimit ?? 0) <= 0) {
        throw new Error('Enter a credit limit greater than zero.');
      }
      if (balance > (creditLimit ?? 0)) {
        throw new Error('The outstanding balance cannot exceed the credit limit.');
      }
    }
    const newSource: FundSource = {
      ...sourceData,
      balance,
      ...(sourceData.type === 'credit_card' ? { creditLimit } : {}),
      id: `src_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    };
    setFundSources(prev => [...prev, newSource]);
  };

  const updateFundSourceBalance = (id: string, newBalance: number) => {
    const balance = roundMoney(newBalance);
    if (!Number.isFinite(balance) || balance < 0) {
      throw new Error('A fund source balance cannot be negative or invalid.');
    }
    const source = fundSources.find(item => item.id === id);
    if (source?.type === 'credit_card' && balance > (source.creditLimit ?? 0)) {
      throw new Error('A credit-card balance cannot exceed its credit limit.');
    }
    setFundSources(prev =>
      prev.map(src => (src.id === id ? { ...src, balance } : src))
    );
  };

  const editFundSource = (id: string, updates: Partial<FundSource>) => {
    const source = fundSources.find(item => item.id === id);
    if (!source) throw new Error('The selected account could not be found.');
    const type = updates.type ?? source.type;
    const balance = roundMoney(updates.balance ?? source.balance);
    const creditLimit = updates.creditLimit === undefined
      ? source.creditLimit
      : roundMoney(updates.creditLimit);
    if (!Number.isFinite(balance) || balance < 0) {
      throw new Error('A fund source balance cannot be negative or invalid.');
    }
    if (type === 'credit_card') {
      if (!Number.isFinite(creditLimit) || (creditLimit ?? 0) <= 0) {
        throw new Error('Enter a credit limit greater than zero.');
      }
      if (balance > (creditLimit ?? 0)) {
        throw new Error('The outstanding balance cannot exceed the credit limit.');
      }
    } else if (source.type === 'credit_card' && balance > 0) {
      throw new Error('Pay off the credit-card balance before changing its account type.');
    }
    setFundSources(prev =>
      prev.map(src => (src.id === id
        ? {
            ...src,
            ...updates,
            type,
            balance,
            ...(type === 'credit_card' ? { creditLimit } : { creditLimit: undefined }),
          }
        : src))
    );
  };

  const deleteFundSource = (id: string) => {
    const source = fundSources.find(item => item.id === id);
    if (source?.type === 'credit_card' && source.balance > 0) {
      throw new Error('Pay off this credit card before removing the account.');
    }
    setFundSources(prev => prev.filter(src => src.id !== id));
  };

  const transferFunds = (fromId: string, toId: string, amount: number) => {
    const transferAmount = roundMoney(amount);
    if (!Number.isFinite(transferAmount) || transferAmount <= 0) {
      throw new Error('Enter an amount greater than zero.');
    }
    if (!fromId || !toId || fromId === toId) {
      throw new Error('Choose two different accounts.');
    }

    const fromSource = fundSources.find(source => source.id === fromId);
    const toSource = fundSources.find(source => source.id === toId);
    if (!fromSource || !toSource) {
      throw new Error('One of the selected accounts is no longer available.');
    }
    if (fromSource.type === 'credit_card') {
      throw new Error('Credit-card accounts cannot be used as a transfer source.');
    }
    if (!Number.isFinite(fromSource.balance) || fromSource.balance < 0) {
      throw new Error('The source account balance is invalid.');
    }
    if (!Number.isFinite(toSource.balance) || toSource.balance < 0) {
      throw new Error('The destination account balance is invalid.');
    }
    if (roundMoney(fromSource.balance) < transferAmount) {
      throw new Error('The source account does not have enough balance.');
    }
    if (toSource.type === 'credit_card') {
      if (roundMoney(toSource.balance) < transferAmount) {
        throw new Error('A credit-card payment cannot exceed the amount currently owed.');
      }
    }

    setFundSources(prev => prev.map(source => {
      if (source.id === fromId) {
        return { ...source, balance: roundMoney(source.balance - transferAmount) };
      }
      if (source.id === toId) {
        return {
          ...source,
          balance: source.type === 'credit_card'
            ? roundMoney(source.balance - transferAmount)
            : addMoney(source.balance, transferAmount),
        };
      }
      return source;
    }));
  };

  // Add Expense
  const addExpense = (expenseData: Omit<Expense, 'id' | 'createdAt'>): Expense => {
    const amount = roundMoney(expenseData.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Enter an expense amount greater than zero.');
    }
    if (!isValidDateKey(expenseData.date)) {
      throw new Error('Enter a valid expense date.');
    }

    const source = fundSources.find(src => src.id === expenseData.fundSourceId);
    if (expenseData.paymentMethod === 'cash') {
      if (!source || source.type === 'credit_card') {
        throw new Error('Select a cash, bank, or e-wallet account.');
      }
      if (!Number.isFinite(source.balance) || source.balance < 0) {
        throw new Error('The selected account balance is invalid.');
      }
      if (roundMoney(source.balance) < amount) {
        throw new Error('This fund source does not have enough balance for the expense.');
      }
    }
    if (expenseData.paymentMethod === 'credit') {
      if (!source || source.type !== 'credit_card') {
        throw new Error('Select a valid credit-card account.');
      }
      if (
        !Number.isFinite(source.balance) ||
        source.balance < 0 ||
        !Number.isFinite(source.creditLimit) ||
        (source.creditLimit ?? 0) <= 0 ||
        roundMoney((source.creditLimit ?? 0) - source.balance) < amount
      ) {
        throw new Error('This credit card does not have enough available credit.');
      }
    }

    const bnplAccount = expenseData.paymentMethod === 'bnpl'
      ? bnplAccounts.find(account => account.id === expenseData.bnplDetails?.bnplAccountId)
      : undefined;
    if (expenseData.paymentMethod === 'bnpl') {
      const details = expenseData.bnplDetails;
      if (!bnplAccount || !details) throw new Error('Select a valid BNPL account.');
      if (!Number.isInteger(details.installments) || details.installments < 1 || details.installments > 12) {
        throw new Error('Select an installment term between 1 and 12 months.');
      }
      if (
        roundMoney(details.totalAmount) !== amount ||
        !Number.isFinite(details.monthlyPayment) ||
        details.monthlyPayment <= 0 ||
        roundMoney(details.monthlyPayment) !== roundMoney(amount / details.installments) ||
        !isValidDateKey(details.firstDueDate)
      ) {
        throw new Error('The BNPL amount, installment payment, or first due date is invalid.');
      }
      if (roundMoney(bnplAccount.creditLimit - bnplAccount.usedAmount) < amount) {
        throw new Error('This BNPL account does not have enough available credit.');
      }
    }

    const newId = `exp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const createdAt = new Date().toISOString();
    const newExpense: Expense = {
      ...expenseData,
      amount,
      id: newId,
      createdAt,
      ...(expenseData.linkedWishlistId
        ? {
            wishlistStatusBeforePurchase: wishlist.find(item => item.id === expenseData.linkedWishlistId)?.status,
          }
        : {}),
    };

    // Cash and debit purchases reduce the selected balance immediately.
    if (expenseData.paymentMethod === 'cash') {
      setFundSources(prev =>
        prev.map(src => {
          if (src.id === expenseData.fundSourceId) {
            return {
              ...src,
              balance: roundMoney(src.balance - amount),
            };
          }
          return src;
        })
      );
    }

    if (expenseData.paymentMethod === 'credit') {
      setFundSources(prev =>
        prev.map(src => src.id === expenseData.fundSourceId
          ? { ...src, balance: addMoney(src.balance, amount) }
          : src)
      );
    }

    // If BNPL: track on BNPL account used amount
    if (expenseData.paymentMethod === 'bnpl' && expenseData.bnplDetails) {
      setBnplAccounts(prev =>
        prev.map(acc => {
          if (acc.id === expenseData.bnplDetails?.bnplAccountId) {
            const newUsed = addMoney(acc.usedAmount, amount);
            return {
              ...acc,
              usedAmount: newUsed,
              availableLimit: roundMoney(Math.max(0, acc.creditLimit - newUsed)),
            };
          }
          return acc;
        })
      );
    }

    // Add to expenses list
    setExpenses(prev => [newExpense, ...prev]);

    // Apply spending to the budget period in which the purchase occurred.
    const expensePeriodKey = expenseData.date.slice(0, 7);
    setIncomePlans(prev => {
      return prev.map(plan => {
        if (plan.periodKey === expensePeriodKey) {
          const updatedAllocations = plan.allocations.map(alloc => {
            if (alloc.id === expenseData.allocationId) {
              return {
                ...alloc,
                spentAmount: addMoney(alloc.spentAmount, amount),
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
    if ((expenseToDelete.bnplDetails?.installmentsPaid || expenseToDelete.bnplDetails?.payments?.length || 0) > 0) {
      throw new Error('This BNPL plan has recorded payments and cannot be deleted.');
    }

    // Refund fund source if it was cash/debit
    if (expenseToDelete.paymentMethod === 'cash') {
      setFundSources(prev =>
        prev.map(src => {
          if (src.id === expenseToDelete.fundSourceId) {
            return {
              ...src,
              balance: addMoney(src.balance, expenseToDelete.amount),
            };
          }
          return src;
        })
      );
    }

    if (expenseToDelete.paymentMethod === 'credit') {
      const source = fundSources.find(item => item.id === expenseToDelete.fundSourceId);
      if (source?.type === 'credit_card') {
        if (roundMoney(source.balance) < roundMoney(expenseToDelete.amount)) {
          throw new Error('This purchase cannot be removed because the current amount owed is lower than its amount.');
        }
        setFundSources(prev =>
          prev.map(item => item.id === source.id
            ? { ...item, balance: roundMoney(item.balance - expenseToDelete.amount) }
            : item)
        );
      }
    }

    // Revert BNPL usage if it was BNPL
    if (expenseToDelete.paymentMethod === 'bnpl' && expenseToDelete.bnplDetails) {
      setBnplAccounts(prev =>
        prev.map(acc => {
          if (acc.id === expenseToDelete.bnplDetails?.bnplAccountId) {
            const newUsed = roundMoney(Math.max(0, acc.usedAmount - expenseToDelete.amount));
            return {
              ...acc,
              usedAmount: newUsed,
              availableLimit: roundMoney(Math.max(0, acc.creditLimit - newUsed)),
            };
          }
          return acc;
        })
      );
    }

    // Revert spending in the same budget period as the original purchase.
    const expensePeriodKey = expenseToDelete.date.slice(0, 7);
    setIncomePlans(prev =>
      prev.map(plan => {
        if (plan.periodKey !== expensePeriodKey) return plan;
        const updatedAllocations = plan.allocations.map(alloc => {
          if (alloc.id === expenseToDelete.allocationId) {
            return {
              ...alloc,
              spentAmount: roundMoney(Math.max(0, alloc.spentAmount - expenseToDelete.amount)),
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
    if (expenseToDelete.linkedWishlistId) {
      setWishlist(prev =>
        prev.map(item =>
          item.id === expenseToDelete.linkedWishlistId
            ? { ...item, status: expenseToDelete.wishlistStatusBeforePurchase || 'Planning' }
            : item
        )
      );
    }
  };

  // Save Income Plan
  const saveIncomePlan = (updatedPlan: IncomePlan) => {
    const planWithCalculatedSpending: IncomePlan = {
      ...updatedPlan,
      salary: roundMoney(updatedPlan.salary),
      additionalIncome: roundMoney(updatedPlan.additionalIncome),
      totalIncome: addMoney(updatedPlan.salary, updatedPlan.additionalIncome),
      allocations: updatedPlan.allocations.map(allocation => ({
        ...allocation,
        spentAmount: expenses
          .filter(expense =>
            expense.date.startsWith(updatedPlan.periodKey) &&
            expense.allocationId === allocation.id
          )
          .reduce((sum, expense) => addMoney(sum, expense.amount), 0),
      })),
    };
    setIncomePlans(prev => {
      const index = prev.findIndex(p => p.periodKey === planWithCalculatedSpending.periodKey);
      if (index >= 0) {
        const copy = [...prev];
        copy[index] = planWithCalculatedSpending;
        return copy;
      }
      return [planWithCalculatedSpending, ...prev];
    });
  };

  // Wishlist Actions
  const addWishlistItem = (itemData: Omit<WishlistItem, 'id' | 'createdAt'>) => {
    const newItem: WishlistItem = {
      ...itemData,
      id: `wish_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: getLocalDateKey(),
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
      dueDay: loanData.dueDay ?? Number(loanData.nextDueDate.split('-')[2]),
      id: `loan_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: getLocalDateKey(),
    };
    setLoans(prev => [newLoan, ...prev]);
  };

  const editLoan = (id: string, updates: Partial<Loan>) => {
    setLoans(prev =>
      prev.map(l => (l.id === id
        ? {
            ...l,
            ...updates,
            ...(updates.nextDueDate
              ? { dueDay: Number(updates.nextDueDate.split('-')[2]) }
              : {}),
          }
        : l))
    );
  };

  const deleteLoan = (id: string) => {
    setLoans(prev => prev.filter(l => l.id !== id));
  };

  // Pay Loan Installment
  const payLoanInstallment = (loanId: string, amount: number, fundSourceId: string) => {
    const loan = loans.find(l => l.id === loanId);
    const source = fundSources.find(s => s.id === fundSourceId);
    const payment = roundMoney(amount);
    if (!loan || loan.status !== 'Active') throw new Error('Select an active loan to pay.');
    if (!source || source.type === 'credit_card') {
      throw new Error('Select a cash, bank, or e-wallet account to pay from.');
    }
    if (!Number.isFinite(payment) || payment <= 0) throw new Error('Enter a valid payment amount.');

    const breakdown = calculateLoanPayment(
      loan.remainingBalance,
      payment,
      loan.interestRate,
    );
    if (payment > breakdown.payoffAmount) {
      throw new Error(`The payment cannot exceed the payoff amount of ₱${breakdown.payoffAmount.toFixed(2)}.`);
    }
    const minimumPayment = Math.min(
      Math.max(roundMoney(loan.monthlyPayment), addMoney(breakdown.interest, 0.01)),
      breakdown.payoffAmount,
    );
    if (payment < minimumPayment) {
      throw new Error('The payment must cover the scheduled installment or the full payoff amount.');
    }

    // addExpense performs the single balance deduction and records the transaction.
    addExpense({
      itemName: `${loan.name} Monthly Payment`,
      amount: payment,
      category: 'Loan & Debt Repayment',
      date: getLocalDateKey(),
      fundSourceId,
      fundSourceName: source.name,
      paymentMethod: 'cash',
      allocationId: currentIncomePlan.allocations[0]?.id || 'alloc_loan',
      allocationName: currentIncomePlan.allocations[0]?.name || 'Living Essentials',
      notes: `Loan payment for ${loan.lender}. Interest: ₱${breakdown.interest.toFixed(2)}; principal: ₱${breakdown.principalPaid.toFixed(2)}.`,
    });

    const newRemainingBalance = breakdown.remainingBalance;
    const newStatus = newRemainingBalance === 0 ? 'Paid Off' : 'Active';
    setLoans(prev =>
      prev.map(l => {
        if (l.id === loanId) {
          return {
            ...l,
            remainingBalance: newRemainingBalance,
            remainingMonths: newStatus === 'Paid Off'
              ? 0
              : Math.max(0, l.remainingMonths - 1),
            nextDueDate: newStatus === 'Paid Off'
              ? l.nextDueDate
              : addMonthsToDateKey(
                  l.nextDueDate,
                  1,
                  l.dueDay ?? Number(l.nextDueDate.split('-')[2]),
                ),
            dueDay: l.dueDay ?? Number(l.nextDueDate.split('-')[2]),
            status: newStatus,
          };
        }
        return l;
      })
    );

  };

  const payBNPLInstallment = (expenseId: string, fundSourceId: string) => {
    const expense = expenses.find(item => item.id === expenseId);
    const details = expense?.bnplDetails;
    const account = details && bnplAccounts.find(item => item.id === details.bnplAccountId);
    const source = fundSources.find(item => item.id === fundSourceId);
    if (!expense || expense.paymentMethod !== 'bnpl' || !details || !account) {
      throw new Error('The BNPL plan or account could not be found.');
    }
    if (!source || source.type === 'credit_card') {
      throw new Error('Select a cash, bank, or e-wallet account to pay from.');
    }

    const payments = details.payments || [];
    const paidCount = details.installmentsPaid ?? payments.length;
    if (
      !Number.isInteger(details.installments) ||
      details.installments < 1 ||
      details.installments > 12 ||
      paidCount < 0 ||
      paidCount >= details.installments
    ) {
      throw new Error('All installments for this BNPL plan have already been paid.');
    }
    const totalPaid = payments.length > 0
      ? payments.reduce((sum, payment) => addMoney(sum, payment.amount), 0)
      : roundMoney(details.monthlyPayment * paidCount);
    const paymentAmount = calculateBNPLInstallmentAmount(
      details.totalAmount,
      details.monthlyPayment,
      totalPaid,
    );
    if (paymentAmount <= 0) throw new Error('There is no outstanding amount on this BNPL plan.');
    if (
      !Number.isFinite(source.balance) ||
      source.balance < 0 ||
      roundMoney(source.balance) < paymentAmount
    ) {
      throw new Error('This fund source does not have enough balance for the installment.');
    }

    setFundSources(prev =>
      prev.map(item => item.id === source.id
        ? { ...item, balance: roundMoney(item.balance - paymentAmount) }
        : item)
    );
    const newUsedAmount = roundMoney(Math.max(0, account.usedAmount - paymentAmount));
    setBnplAccounts(prev =>
      prev.map(item => item.id === account.id
        ? {
            ...item,
            usedAmount: newUsedAmount,
            availableLimit: roundMoney(Math.max(0, item.creditLimit - newUsedAmount)),
          }
        : item)
    );
    setExpenses(prev =>
      prev.map(item => item.id === expenseId
        ? {
            ...item,
            bnplDetails: {
              ...details,
              installmentsPaid: paidCount + 1,
              payments: [
                ...payments,
                {
                  date: getLocalDateKey(),
                  amount: paymentAmount,
                  fundSourceId: source.id,
                  fundSourceName: source.name,
                },
              ],
            },
          }
        : item)
    );
  };

  // Aggregate Upcoming Dues from Loans & BNPL purchases
  const upcomingDues = useMemo<UpcomingDueItem[]>(() => {
    const today = getLocalDateKey();
    const items: UpcomingDueItem[] = [];

    // 1. From Active Loans
    loans
      .filter(l => l.status === 'Active')
      .forEach(loan => {
        const daysLeft = daysBetweenDateKeys(today, loan.nextDueDate);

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
        const payments = details.payments || [];
        const paidCount = details.installmentsPaid ?? payments.length;
        if (paidCount >= details.installments) return;
        const totalPaid = payments.length > 0
          ? payments.reduce((sum, payment) => addMoney(sum, payment.amount), 0)
          : roundMoney(details.monthlyPayment * paidCount);
        const dueDate = addMonthsToDateKey(details.firstDueDate, paidCount);
        const amountDue = calculateBNPLInstallmentAmount(
          details.totalAmount,
          details.monthlyPayment,
          totalPaid,
        );

        items.push({
          id: `due_bnpl_${exp.id}`,
          title: exp.itemName,
          type: 'bnpl',
          provider: details.providerName,
          amount: amountDue,
          dueDate,
          daysLeft: daysBetweenDateKeys(today, dueDate),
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
    setEmergencyFundSourceId(null);
    setCreditLiabilities(0);
    setDebtLiabilities(0);
    setLentAmount(0);
    setHasCompletedOnboarding(false);
  };

  // Export JSON
  const exportBackupJson = () => {
    const backupData = {
      version: '3.0',
      exportedAt: new Date().toISOString(),
      fundSources,
      incomePlans,
      expenses,
      wishlist,
      bnplAccounts,
      loans,
      currentPeriodKey,
      hasCompletedOnboarding,
      desiredEmergencyFundTarget,
      emergencyFundSourceId,
      creditLiabilities,
      debtLiabilities,
      lentAmount,
    };
    return JSON.stringify(backupData, null, 2);
  };

  // Import JSON
  const importBackupJson = (jsonStr: string): boolean => {
    try {
      const data: unknown = JSON.parse(jsonStr);
      if (!isRecord(data)) return false;
      const arrayFields = ['fundSources', 'incomePlans', 'expenses', 'wishlist', 'bnplAccounts', 'loans'];
      if (arrayFields.some(field => data[field] !== undefined && !Array.isArray(data[field]))) return false;
      if (data.currentPeriodKey !== undefined && typeof data.currentPeriodKey !== 'string') return false;
      if (data.hasCompletedOnboarding !== undefined && typeof data.hasCompletedOnboarding !== 'boolean') return false;
      for (const field of ['creditLiabilities', 'debtLiabilities', 'lentAmount']) {
        if (data[field] !== undefined && (typeof data[field] !== 'number' || !Number.isFinite(data[field]))) {
          return false;
        }
      }
      if (
        data.desiredEmergencyFundTarget !== undefined &&
        data.desiredEmergencyFundTarget !== null &&
        (typeof data.desiredEmergencyFundTarget !== 'number' || !Number.isFinite(data.desiredEmergencyFundTarget))
      ) return false;
      if (data.emergencyFundSourceId !== undefined && data.emergencyFundSourceId !== null &&
        typeof data.emergencyFundSourceId !== 'string') return false;

      if (Array.isArray(data.fundSources)) setFundSources(data.fundSources as FundSource[]);
      if (Array.isArray(data.incomePlans)) setIncomePlans(data.incomePlans as IncomePlan[]);
      if (Array.isArray(data.expenses)) setExpenses(data.expenses as Expense[]);
      if (Array.isArray(data.wishlist)) setWishlist(data.wishlist as WishlistItem[]);
      if (Array.isArray(data.bnplAccounts)) setBnplAccounts(data.bnplAccounts as BNPLAccount[]);
      if (Array.isArray(data.loans)) setLoans(data.loans as Loan[]);
      if (typeof data.currentPeriodKey === 'string') setCurrentPeriodKeyState(data.currentPeriodKey);
      if (typeof data.hasCompletedOnboarding === 'boolean') setHasCompletedOnboarding(data.hasCompletedOnboarding);
      if (data.desiredEmergencyFundTarget === null || typeof data.desiredEmergencyFundTarget === 'number') {
        setDesiredEmergencyFundTarget(data.desiredEmergencyFundTarget);
      }
      if (data.emergencyFundSourceId === null || typeof data.emergencyFundSourceId === 'string') {
        setEmergencyFundSourceId(data.emergencyFundSourceId);
      }
      if (typeof data.creditLiabilities === 'number') setCreditLiabilities(data.creditLiabilities);
      if (typeof data.debtLiabilities === 'number') setDebtLiabilities(data.debtLiabilities);
      if (typeof data.lentAmount === 'number') setLentAmount(data.lentAmount);
      return true;
    } catch {
      return false;
    }
  };

  // Computed Aggregates
  const totalNetWorth = useMemo(() => {
    return fundSources.reduce(
      (sum, src) => addMoney(sum, src.type === 'credit_card' ? -src.balance : src.balance || 0),
      0,
    );
  }, [fundSources]);

  const totalPeriodIncome = useMemo(() => {
    return addMoney(
      currentIncomePlan.salary,
      currentIncomePlan.additionalIncome,
    );
  }, [currentIncomePlan]);

  const totalPeriodExpenses = useMemo(() => {
    return expenses
      .filter(exp => exp.date.startsWith(currentPeriodKey) && exp.category !== 'Savings & Investments')
      .reduce((sum, exp) => addMoney(sum, exp.amount), 0);
  }, [expenses, currentPeriodKey]);

  const totalPeriodSaved = useMemo(() => {
    return expenses
      .filter(exp => exp.date.startsWith(currentPeriodKey) && exp.category === 'Savings & Investments')
      .reduce((sum, exp) => addMoney(sum, exp.amount), 0);
  }, [expenses, currentPeriodKey]);

  const totalPeriodRemaining = useMemo(() => {
    return roundMoney(totalPeriodIncome - totalPeriodExpenses - totalPeriodSaved);
  }, [totalPeriodIncome, totalPeriodExpenses, totalPeriodSaved]);

  const savingsRate = useMemo(() => {
    if (totalPeriodIncome <= 0) return 0;
    return Math.round((totalPeriodSaved / totalPeriodIncome) * 100);
  }, [totalPeriodIncome, totalPeriodSaved]);

  const totalOutstandingLoans = useMemo(() => {
    return loans
      .filter(l => l.status === 'Active')
      .reduce((sum, l) => addMoney(sum, l.remainingBalance), 0);
  }, [loans]);

  const totalBNPLUsed = useMemo(() => {
    return bnplAccounts.reduce((sum, b) => addMoney(sum, b.usedAmount), 0);
  }, [bnplAccounts]);

  const totalCreditCardBalance = useMemo(() => {
    return fundSources
      .filter(source => source.type === 'credit_card')
      .reduce((sum, source) => addMoney(sum, source.balance), 0);
  }, [fundSources]);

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
        isFinanceDataLoading,
        financeDataError,
        financeDataSaveError,
        retryFinanceData,
        flushFinanceData,
        setTheme,
        toggleTheme,
        completeOnboarding,
        resetOnboarding,
        setCurrentPeriodKey,
        addFundSource,
        updateFundSourceBalance,
        editFundSource,
        deleteFundSource,
        transferFunds,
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
        payBNPLInstallment,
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
        totalPeriodSaved,
        totalPeriodRemaining,
        savingsRate,
        totalOutstandingLoans,
        totalBNPLUsed,
        totalCreditCardBalance,
        desiredEmergencyFundTarget,
        emergencyFundSourceId,
        setEmergencyFundSourceId,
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
