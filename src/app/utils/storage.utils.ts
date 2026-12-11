import { Budget } from '../models/budget.model';
import { Goal } from '../models/goal.model';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, Transaction } from '../models/transaction.model';
import { getDateValidationError } from './date.utils';

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidStoredGoal(value: unknown): value is Goal {
  if (!isRecord(value)) return false;

  const { id, name, targetAmount, savedAmount } = value;

  // ID kontrolü
  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) {
    return false;
  }

  if (typeof name !== 'string' || name.trim().length <= 0) return false;

  if (typeof targetAmount !== 'number' || !Number.isFinite(targetAmount) || targetAmount <= 0)
    return false;

  if (
    typeof savedAmount !== 'number' ||
    !Number.isFinite(savedAmount) ||
    savedAmount < 0 ||
    savedAmount > targetAmount
  )
    return false;

  return true;
}

export function isValidStoredBudget(value: unknown): value is Budget {
  if (!isRecord(value)) return false;
  const { id, category, month, limit } = value;

  const categoryIsValid = EXPENSE_CATEGORIES.some(
    (expenseCategory) => expenseCategory === category,
  );

  const regex = /^\d{4}-(0[1-9]|1[0-2])$/;

  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return false;

  if (!categoryIsValid) return false;

  if (typeof month !== 'string' || !regex.test(month)) {
    return false;
  }

  if (typeof limit !== 'number' || !Number.isFinite(limit) || limit <= 0) return false;

  return true;
}

export function isValidStoredTransaction(value: unknown): value is Transaction {
  if (!isRecord(value)) return false;
  const { id, description, amount, type, category, date } = value;

  if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) return false;

  if (typeof description !== 'string' || description.trim().length === 0) return false;

  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return false;

  if (type !== 'income' && type !== 'expense') return false;

  if (type === 'income') {
    const categoryIsValid = INCOME_CATEGORIES.some((incomeCategory) => incomeCategory === category);
    if (!categoryIsValid) return false;
  } else {
    const categoryIsValid = EXPENSE_CATEGORIES.some(
      (expenseCategory) => expenseCategory === category,
    );
    if (!categoryIsValid) return false;
  }

  if (getDateValidationError(date) !== null) return false;

  return true;
}

export function isValidStoredArray<T extends { id: number }>(
  value: unknown,
  validator: (item: unknown) => item is T,
): value is T[] {
  if (!Array.isArray(value)) return false;

  const ids = new Set<number>();
  for (const item of value) {
    if (!validator(item)) return false;
    if (ids.has(item.id)) return false;
    ids.add(item.id);
  }

  return true;
}

export function isValidStoredBudgetArray(value: unknown): value is Budget[] {
  if (!isValidStoredArray(value, isValidStoredBudget)) return false;

  const keys = new Set<string>();
  for (const item of value) {
    const key = `${item.month}:${item.category}`;
    if (keys.has(key)) return false;
    keys.add(key);
  }

  return true;
}
