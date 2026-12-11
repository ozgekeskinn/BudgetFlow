import { describe, expect, it } from 'vitest';
import { CategoryPipe } from './category-pipe';
import type { TransactionCategory } from '../models/transaction.model';

describe('CategoryPipe', () => {
  const pipe = new CategoryPipe();
  // Independent expected labels: do not use CATEGORY_LABELS as the test oracle.
  const cases = [
    ['salary', 'Maaş'], ['freelance', 'Freelance'], ['investment', 'Yatırım'],
    ['gift', 'Hediye'], ['other-income', 'Diğer Gelirler'], ['groceries', 'Market'],
    ['rent', 'Kira'], ['bills', 'Faturalar'], ['transportation', 'Ulaşım'],
    ['food', 'Yeme İçme'], ['health', 'Sağlık'], ['education', 'Eğitim'],
    ['shopping', 'Alışveriş'], ['entertainment', 'Eğlence'], ['other-expense', 'Diğer Giderler'],
  ] as const satisfies readonly (readonly [TransactionCategory, string])[];

  it('creates an instance', () => expect(pipe).toBeTruthy());

  it.each(cases)('maps %s to %s', (value, label) => {
    expect(pipe.transform(value)).toBe(label);
  });

  it.each([null, undefined])('returns a placeholder for %s', value => {
    expect(pipe.transform(value)).toBe('—');
  });

  it.each(['unknown', '', 'SALARY', 'constructor', 'toString', '__proto__', 'hasOwnProperty'])(
    'rejects unknown or inherited key %s', value => {
      expect(pipe.transform(value as TransactionCategory)).toBe('Bilinmeyen Kategori');
    },
  );
});
