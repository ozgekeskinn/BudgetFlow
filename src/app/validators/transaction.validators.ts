import type { AbstractControl, ValidationErrors } from '@angular/forms';

import { getDateValidationError } from '../utils/date.utils';

import { isIncomeCategory, isExpenseCategory } from '../utils/transaction.utils';

export function transactionTypeValidator(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;
  if (value === null || value === undefined || value === '') return null;
  if (value !== 'expense' && value !== 'income') return { invalidType: true };
  return null;
}

export function validDateValidator(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;

  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value !== 'string') {
    return { invalidDate: true };
  }

  const dateError = getDateValidationError(value);

  if (dateError === 'invalid-date') {
    return { invalidDate: true };
  }

  return null;
}

export function categoryCompatibilityValidator(control: AbstractControl): ValidationErrors | null {
  const type: unknown = control.get('type')?.value;

  const category: unknown = control.get('category')?.value;

  if (category === null || category === undefined || category === '') {
    return null;
  }

  if (type !== 'income' && type !== 'expense') {
    return null;
  }

  const isValidCategory =
    type === 'income' ? isIncomeCategory(category) : isExpenseCategory(category);

  if (!isValidCategory) {
    return { categoryMismatch: true };
  }

  return null;
}
