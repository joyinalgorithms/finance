export const roundMoney = (amount: number): number =>
  Math.round((amount + Number.EPSILON) * 100) / 100;

export const addMoney = (...amounts: number[]): number =>
  roundMoney(amounts.reduce((total, amount) => total + amount, 0));

export const getLocalDateKey = (date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const isValidDateKey = (dateKey: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false;
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
};

export const addMonthsToDateKey = (dateKey: string, months: number, desiredDay?: number): string => {
  const [year, month, day] = dateKey.split('-').map(Number);
  if (!year || !month || !day || !Number.isInteger(months)) return dateKey;

  const targetMonthIndex = year * 12 + month - 1 + months;
  const targetYear = Math.floor(targetMonthIndex / 12);
  const targetMonth = targetMonthIndex % 12;
  const lastDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();

  const dayOfMonth = desiredDay && desiredDay >= 1 && desiredDay <= 31 ? desiredDay : day;
  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(Math.min(dayOfMonth, lastDay)).padStart(2, '0')}`;
};

export const daysBetweenDateKeys = (from: string, to: string): number => {
  const [fromYear, fromMonth, fromDay] = from.split('-').map(Number);
  const [toYear, toMonth, toDay] = to.split('-').map(Number);
  const fromTime = Date.UTC(fromYear, fromMonth - 1, fromDay);
  const toTime = Date.UTC(toYear, toMonth - 1, toDay);
  return Math.round((toTime - fromTime) / 86_400_000);
};

export interface LoanPaymentBreakdown {
  interest: number;
  principalPaid: number;
  payoffAmount: number;
  remainingBalance: number;
}

export const calculateLoanPayment = (
  balance: number,
  payment: number,
  annualInterestRate: number,
): LoanPaymentBreakdown => {
  const interest = roundMoney(balance * annualInterestRate / 1200);
  const payoffAmount = addMoney(balance, interest);
  const appliedPayment = Math.min(roundMoney(payment), payoffAmount);
  const principalPaid = Math.min(balance, roundMoney(Math.max(0, appliedPayment - interest)));

  return {
    interest,
    principalPaid,
    payoffAmount,
    remainingBalance: roundMoney(Math.max(0, balance - principalPaid)),
  };
};

export const calculateBNPLInstallmentAmount = (
  totalAmount: number,
  monthlyPayment: number,
  amountPaid: number,
): number => {
  const remainingBalance = Math.max(0, roundMoney(totalAmount - amountPaid));
  const scheduledPayment = roundMoney(monthlyPayment);

  return roundMoney(remainingBalance <= roundMoney(scheduledPayment + 0.01)
    ? remainingBalance
    : scheduledPayment);
};
