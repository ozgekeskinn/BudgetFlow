import type { AbstractControl, ValidationErrors } from '@angular/forms';

export function whitespaceValidator(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;

  if (typeof value !== 'string') return null;

  if (value === '') return null;

  if (value.trim() === '') {
    return { whitespace: true };
  }

  return null;
}

export function positiveAmountValidator(control: AbstractControl): ValidationErrors | null {
  const value: unknown = control.value;

  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (typeof value !== 'number') {
    return { positiveAmount: true };
  }

  if (!Number.isFinite(value) || value <= 0) {
    return { positiveAmount: true };
  }

  return null;
}
