import type { AbstractControl, ValidationErrors } from '@angular/forms';
import { DATE_PATTERN } from '../constants/validation';
import {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  type TransactionCategory,
} from '../models/transaction.model';

export function whitespaceValidator(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;

  if (typeof value !== 'string') return null;

  if (value === '') return null;

  if (value.trim() === '') return { whitespace: true };

  return null;
}

export function positiveAmountValidator(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;

  if (value === null || value === undefined || value === '') return null;

  if (typeof value !== 'number') return { positiveAmount: true };

  if (!Number.isFinite(value) || value <= 0) return { positiveAmount: true };

  return null;
}

export function transactionTypeValidator(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (value === null || value === undefined || value === '') return null;
  if (value !== 'expense' && value !== 'income') return { invalidType: true };
  return null;
}

export function validDateValidator(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;

  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') return { invalidDate: true };
  if (!DATE_PATTERN.test(value)) return null;

  const parsedDate: Date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime())) return { invalidDate: true };

  const normalizedDate: string = parsedDate.toISOString().slice(0, 10);
  if (normalizedDate !== value) return { invalidDate: true };

  return null;
}

export function categoryCompatibilityValidator(control: AbstractControl): ValidationErrors | null {
  const type: unknown = control.get('type')?.value;
  const category: unknown = control.get('category')?.value;

  if (category === null || category === undefined || category === '') return null;

  if (type !== 'income' && type !== 'expense') return null;

  const allowedCategories: readonly TransactionCategory[] =
    type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const isValidCategory: boolean = allowedCategories.some((allowedCategory) => {
    return allowedCategory === category;
  });

  if (!isValidCategory) return { categoryMismatch: true };

  return null;
}
