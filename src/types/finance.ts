export type FundSourceType = 'bank' | 'ewallet' | 'cash' | 'credit_card';

export interface FundSource {
  id: string;
  name: string;
  type: FundSourceType;
  balance: number; // Available funds for asset accounts; outstanding balance for credit cards.
  creditLimit?: number;
  currency: string;
  accountNumber?: string;
  isPreset?: boolean;
  color?: string;
  iconName?: string;
  cardImageUrl?: string;
  cardSkin?: 'obsidian' | 'titanium' | 'emerald' | 'navy' | 'crimson' | 'gold' | 'pearl';
}

export interface BudgetAllocation {
  id: string;
  name: string;
  percentage: number; // 0 to 100
  targetAmount: number; // in PHP
  spentAmount: number; // accumulated from expenses in this period
  color?: string;
  description?: string;
  assignedFundSourceId?: string; // target bank/e-wallet where this allocation is deposited
  assignedFundSourceName?: string;
  rolloverAmount?: number; // unspent balance rolled over from previous periods
}

export interface IncomePlan {
  id: string;
  periodKey: string; // YYYY-MM
  periodLabel: string; // e.g. "October 2026"
  salary: number; // base salary in PHP
  additionalIncome: number; // side income / freelance
  totalIncome: number;
  allocations: BudgetAllocation[];
  updatedAt: string;
  depositedAt?: string;
}

export type ExpenseCategory = 
  | 'Food & Dining'
  | 'Bills & Utilities'
  | 'Housing & Rent'
  | 'Transportation'
  | 'Groceries'
  | 'Shopping & Goods'
  | 'Health & Wellness'
  | 'Family Contribution'
  | 'Entertainment'
  | 'Education & Learning'
  | 'Savings & Investments'
  | 'Loan & Debt Repayment'
  | 'Other';

export type PaymentMethod = 'cash' | 'credit' | 'bnpl';

export interface BNPLDetails {
  bnplAccountId: string;
  providerName: string;
  totalAmount: number;
  installments: number; // e.g. 1, 3, 6, 12 months
  monthlyPayment: number;
  firstDueDate: string; // YYYY-MM-DD
  interestRate?: number;
  installmentsPaid?: number;
  payments?: BNPLPayment[];
}

export interface BNPLPayment {
  date: string;
  amount: number;
  fundSourceId: string;
  fundSourceName: string;
}

export interface BNPLAccount {
  id: string;
  providerName: string; // e.g. 'SPayLater', 'Maya PayLater', 'LazPayLater', 'Billease', 'Atome'
  creditLimit: number;
  usedAmount: number;
  availableLimit: number;
  billingDay: number; // day of month billing cuts off
  dueDay: number; // day of month payment is due
  color: string;
  notes?: string;
}

export interface Loan {
  id: string;
  name: string; // e.g. 'Pag-IBIG Multi-Purpose Loan', 'BDO Personal Loan', 'SSS Salary Loan'
  lender: string;
  principalAmount: number;
  remainingBalance: number;
  monthlyPayment: number;
  nextDueDate: string; // YYYY-MM-DD
  dueDay?: number;
  interestRate: number; // annual percentage e.g. 6.5
  totalMonths: number;
  remainingMonths: number;
  category: 'Personal' | 'Government' | 'Auto' | 'Housing' | 'Education';
  status: 'Active' | 'Paid Off';
  notes?: string;
  createdAt: string;
}

export interface UpcomingDueItem {
  id: string;
  title: string;
  type: 'loan' | 'bnpl' | 'credit';
  provider: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  daysLeft: number;
  isPaid?: boolean;
  referenceId?: string; // loan ID or expense ID
}

export interface Expense {
  id: string;
  itemName: string;
  amount: number;
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  fundSourceId: string;
  fundSourceName: string;
  paymentMethod: PaymentMethod;
  allocationId: string;
  allocationName: string;
  notes?: string;
  linkedWishlistId?: string;
  wishlistStatusBeforePurchase?: WishlistStatus;
  bnplDetails?: BNPLDetails;
  createdAt: string;
}

export type WishlistStatus = 'Planning' | 'Saved For' | 'Purchased' | 'Postponed';
export type WishlistPriority = 'Low' | 'Medium' | 'High';

export interface WishlistItem {
  id: string;
  itemName: string;
  category: ExpenseCategory;
  estimatedPrice: number;
  status: WishlistStatus;
  priority: WishlistPriority;
  targetDate?: string;
  notes?: string;
  url?: string;
  createdAt: string;
}

export interface AnnualAllocationSummary {
  monthKey: string;
  monthName: string;
  income: number;
  expenses: number;
  allocations: {
    name: string;
    targetAmount: number;
    spentAmount: number;
  }[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedActions?: string[];
}
