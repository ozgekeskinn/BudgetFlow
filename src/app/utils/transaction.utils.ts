import { type IncomeCategory, type ExpenseCategory } from '../models/transaction.model';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../models/transaction.model';

export function isIncomeCategory(value: unknown): value is IncomeCategory {
  return INCOME_CATEGORIES.some((category) => category === value);
}

export function isExpenseCategory(value: unknown): value is ExpenseCategory {
  return EXPENSE_CATEGORIES.some((category) => category === value);
}
