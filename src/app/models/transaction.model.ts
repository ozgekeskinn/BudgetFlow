export type TransactionType = 'income' | 'expense';

// Gelir kategorileri
export const INCOME_CATEGORIES = [
  'salary',
  'freelance',
  'investment',
  'gift',
  'other-income',
] as const;

export type IncomeCategory = (typeof INCOME_CATEGORIES)[number];

// Gider kategorileri
export const EXPENSE_CATEGORIES = [
  'groceries',
  'rent',
  'bills',
  'transportation',
  'food',
  'health',
  'education',
  'shopping',
  'entertainment',
  'other-expense',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export type TransactionCategory = IncomeCategory | ExpenseCategory;

// Finansal işlemlerin ortak özellikleri
interface BaseTransaction {
  id: number;
  description: string;
  amount: number;
  date: string;
}

// Gelir işlemi
export interface IncomeTransaction extends BaseTransaction {
  type: 'income';
  category: IncomeCategory;
}

// Gider işlemi
export interface ExpenseTransaction extends BaseTransaction {
  type: 'expense';
  category: ExpenseCategory;
}

export type Transaction = IncomeTransaction | ExpenseTransaction;

export type TransactionInput = Omit<IncomeTransaction, 'id'> | Omit<ExpenseTransaction, 'id'>;
