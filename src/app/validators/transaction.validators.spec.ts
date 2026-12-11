import { FormControl, FormGroup, Validators } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { DATE_PATTERN } from '../constants/validation';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../models/transaction.model';
import { whitespaceValidator, positiveAmountValidator } from './common.validators';

import {
  transactionTypeValidator,
  validDateValidator,
  categoryCompatibilityValidator,
} from './transaction.validators';

// unknown: çalışma zamanında typed formun dışından gelen değerleri de sınar.
function makeControl(value: unknown): FormControl<unknown> {
  const control = new FormControl<unknown>(null);
  control.setValue(value);
  return control;
}

function makeGroup(type: unknown, category: unknown) {
  return new FormGroup({ type: makeControl(type), category: makeControl(category) });
}

describe('Transaction custom validators', () => {
  describe('whitespaceValidator', () => {
    it.each([' ', '   ', '\t', '\n', ' \t\n '])('yalnızca boşluk: %j', (value) => {
      expect(whitespaceValidator(makeControl(value))).toEqual({ whitespace: true });
    });

    it.each(['', 'Market', ' Market alışverişi ', null, undefined, 123])(
      'whitespace hatası üretmez: %j',
      (value) => {
        expect(whitespaceValidator(makeControl(value))).toBeNull();
      },
    );

    it('boş string için required hatası, boşluk için whitespace hatası üretir', () => {
      const control = new FormControl('', [Validators.required, whitespaceValidator]);
      expect(control.errors).toEqual({ required: true });
      control.setValue('  ');
      expect(control.errors).toEqual({ whitespace: true });
      control.setValue('Market');
      expect(control.errors).toBeNull();
    });
  });

  describe('positiveAmountValidator', () => {
    it.each([0, -1, -500, NaN, Infinity, -Infinity, '750', '0', true, {}])(
      'geçersiz tutarı reddeder: %s',
      (value) => {
        expect(positiveAmountValidator(makeControl(value))).toEqual({ positiveAmount: true });
      },
    );

    it.each([1, 750, 0.5, 0.001, Number.MAX_VALUE])(
      'pozitif sonlu tutarı kabul eder: %s',
      (value) => {
        expect(positiveAmountValidator(makeControl(value))).toBeNull();
      },
    );

    it.each([null, undefined, ''])('boş değeri required validatorına bırakır: %j', (value) => {
      expect(positiveAmountValidator(makeControl(value))).toBeNull();
    });

    it('required ve positiveAmount hatalarını ayırır', () => {
      const control = new FormControl<number | null>(null, [
        Validators.required,
        positiveAmountValidator,
      ]);
      expect(control.errors).toEqual({ required: true });
      control.setValue(0);
      expect(control.errors).toEqual({ positiveAmount: true });
      control.setValue(0.5);
      expect(control.errors).toBeNull();
    });
  });

  describe('transactionTypeValidator', () => {
    it.each(['income', 'expense'])('geçerli türü kabul eder: %s', (value) => {
      expect(transactionTypeValidator(makeControl(value))).toBeNull();
    });

    it.each(['transfer', 'INCOME', ' salary ', 123, true, {}])(
      'geçersiz türü reddeder: %s',
      (value) => {
        expect(transactionTypeValidator(makeControl(value))).toEqual({ invalidType: true });
      },
    );

    it.each([null, undefined, ''])('boş değeri required validatorına bırakır: %j', (value) => {
      expect(transactionTypeValidator(makeControl(value))).toBeNull();
    });
  });

  describe('validDateValidator', () => {
    it.each(['2026-12-07', '2026-02-28', '2024-02-29', '2000-02-29', '2026-01-01'])(
      'geçerli takvim tarihi: %s',
      (value) => {
        expect(validDateValidator(makeControl(value))).toBeNull();
      },
    );

    it.each([
      '2026-02-30',
      '2026-02-29',
      '1900-02-29',
      '2026-04-31',
      '2026-13-01',
      '2026-00-01',
      '2026-01-00',
      '2026-01-32',
    ])('geçersiz takvim tarihi: %s', (value) => {
      // Hata fırlatmak yerine ValidationErrors döndürmesi de sınanır.
      expect(validDateValidator(makeControl(value))).toEqual({ invalidDate: true });
    });

    it.each(['07/12/2026', '2026-2-7', '2026-12-07T00:00:00Z', 'abc'])(
      'yanlış formatı pattern validatorına bırakır: %s',
      (value) => {
        expect(validDateValidator(makeControl(value))).toBeNull();
        const control = new FormControl(value, [
          Validators.pattern(DATE_PATTERN),
          validDateValidator,
        ]);
        expect(control.hasError('pattern')).toBe(true);
        expect(control.hasError('invalidDate')).toBe(false);
      },
    );

    it.each([null, undefined, ''])('boş değeri required validatorına bırakır: %j', (value) => {
      expect(validDateValidator(makeControl(value))).toBeNull();
    });

    it.each([123, true, {}])('string olmayan değeri reddeder: %j', (value) => {
      expect(validDateValidator(makeControl(value))).toEqual({ invalidDate: true });
    });

    it('required, pattern ve invalidDate hatalarını birbirinden ayırır', () => {
      const control = new FormControl('', [
        Validators.required,
        Validators.pattern(DATE_PATTERN),
        validDateValidator,
      ]);
      expect(control.errors).toEqual({ required: true });
      control.setValue('07/12/2026');
      expect(control.hasError('pattern')).toBe(true);
      expect(control.hasError('invalidDate')).toBe(false);
      control.setValue('2026-02-30');
      expect(control.errors).toEqual({ invalidDate: true });
      control.setValue('2024-02-29');
      expect(control.errors).toBeNull();
    });
  });

  describe('categoryCompatibilityValidator', () => {
    it.each(INCOME_CATEGORIES.map((c) => [c] as const))(
      'gelir kategorisini kabul eder: %s',
      (category) => {
        expect(categoryCompatibilityValidator(makeGroup('income', category))).toBeNull();
      },
    );

    it.each(EXPENSE_CATEGORIES.map((c) => [c] as const))(
      'gider kategorisini kabul eder: %s',
      (category) => {
        expect(categoryCompatibilityValidator(makeGroup('expense', category))).toBeNull();
      },
    );

    it.each(EXPENSE_CATEGORIES.map((c) => [c] as const))(
      'gelir için gider kategorisini reddeder: %s',
      (category) => {
        expect(categoryCompatibilityValidator(makeGroup('income', category))).toEqual({
          categoryMismatch: true,
        });
      },
    );

    it.each(INCOME_CATEGORIES.map((c) => [c] as const))(
      'gider için gelir kategorisini reddeder: %s',
      (category) => {
        expect(categoryCompatibilityValidator(makeGroup('expense', category))).toEqual({
          categoryMismatch: true,
        });
      },
    );

    it.each(['income', 'expense'])('bilinmeyen kategoriyi reddeder: %s', (type) => {
      expect(categoryCompatibilityValidator(makeGroup(type, 'unknown'))).toEqual({
        categoryMismatch: true,
      });
    });

    it.each([null, undefined, ''])(
      'boş kategoriyi required validatorına bırakır: %j',
      (category) => {
        expect(categoryCompatibilityValidator(makeGroup('income', category))).toBeNull();
      },
    );

    it.each([null, undefined, '', 'transfer', 123])(
      'geçersiz türü type validatorına bırakır: %j',
      (type) => {
        expect(categoryCompatibilityValidator(makeGroup(type, 'rent'))).toBeNull();
      },
    );

    it('uyumsuzluk hatasını FormControl yerine FormGroup üzerinde tutar', () => {
      const form = new FormGroup(
        { type: new FormControl('income'), category: new FormControl('rent', Validators.required) },
        { validators: [categoryCompatibilityValidator] },
      );
      expect(form.errors).toEqual({ categoryMismatch: true });
      expect(form.controls.category.errors).toBeNull();
      expect(form.invalid).toBe(true);
      form.controls.category.setValue('salary');
      expect(form.errors).toBeNull();
      expect(form.valid).toBe(true);
      form.controls.type.setValue('expense');
      expect(form.errors).toEqual({ categoryMismatch: true });
      form.controls.category.setValue('');
      expect(form.errors).toBeNull();
      expect(form.controls.category.errors).toEqual({ required: true });
      expect(form.invalid).toBe(true);
    });
  });
});
