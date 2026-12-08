import { describe, expect, it } from 'vitest';
import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../models/transaction.model';
import { isIncomeCategory, isExpenseCategory } from './transaction.utils';

describe('Transaction category type guards', () => {
  // Her kategori kendi grubunda kabul edilmeli, diğer grupta reddedilmeli.
  it.each(INCOME_CATEGORIES.map((value) => ({ value })))(
    '$value geçerli bir gelir kategorisidir, gider kategorisi değildir',
    ({ value }) => {
      expect(isIncomeCategory(value)).toBe(true);
      expect(isExpenseCategory(value)).toBe(false);
    },
  );

  it.each(EXPENSE_CATEGORIES.map((value) => ({ value })))(
    '$value geçerli bir gider kategorisidir, gelir kategorisi değildir',
    ({ value }) => {
      expect(isExpenseCategory(value)).toBe(true);
      expect(isIncomeCategory(value)).toBe(false);
    },
  );

  // unknown parametresine farklı veri tipleri gönderilebilir.
  // Strict equality nedeniyle yalnızca tanımlı kategori değerleri kabul edilir.
  const invalidCases: { name: string; value: unknown }[] = [
    { name: 'boş string', value: '' },
    { name: 'boşluk', value: ' ' },
    { name: 'tanımsız kategori', value: 'transfer' },
    { name: 'büyük harfli kategori', value: 'SALARY' },
    { name: 'null', value: null },
    { name: 'undefined', value: undefined },
    { name: 'number', value: 100 },
    { name: 'boolean', value: true },
    { name: 'object', value: { category: 'salary' } },
    { name: 'array', value: ['salary'] },
  ];

  it.each(invalidCases)('$name her iki grup tarafından reddedilir', ({ value }) => {
    expect(isIncomeCategory(value)).toBe(false);
    expect(isExpenseCategory(value)).toBe(false);
  });
});
