import { describe, expect, it } from 'vitest';
import { parsePositiveIntegerId } from './id.utils';

describe('parsePositiveIntegerId', () => {
  describe('Geçerli pozitif tam sayı stringleri', () => {
    it.each([
      ['1', 1],
      ['12', 12],
      ['999', 999],
      ['1000', 1000],
      ['9007199254740991', Number.MAX_SAFE_INTEGER],
    ] as const)('%s değerini %s sayısına dönüştürür', (value, expected) => {
      const result = parsePositiveIntegerId(value);
      expect(result).toBe(expected);
      expect(typeof result).toBe('number');
    });
  });

  describe('Geçersiz format ve güvenli sayı sınırı', () => {
    it.each([
      ['sıfır', '0'],
      ['negatif', '-5'],
      ['ondalık', '2.5'],
      ['başında sıfır', '005'],
      ['harfler', 'abc'],
      ['bilimsel gösterim', '1e3'],
      ['hexadecimal', '0x10'],
      ['boş string', ''],
      ['iki tarafta boşluk', ' 5 '],
      ['sonda boşluk', '5 '],
      ['başta boşluk', ' 5'],
      ['artı işareti', '+5'],
      ['ondalık tam sayı gösterimi', '5.0'],
      ['satır sonu', '5\n'],
      ['tab karakteri', '5\t'],
      ['ASCII dışı rakamlar', '１２'],
      ['MAX_SAFE_INTEGER üzeri', '9007199254740992'],
      ['Infinity sonucuna dönüşebilen çok uzun sayı', '9'.repeat(400)],
    ])('%s için null döndürür', (_label, value) => {
      expect(parsePositiveIntegerId(value)).toBeNull();
    });
  });

  describe('String dışı unknown girdiler', () => {
    const cases: Array<[string, unknown]> = [
      ['null', null],
      ['undefined', undefined],
      ['true', true],
      ['false', false],
      ['number', 12],
      ['object', {}],
      ['array', ['12']],
    ];

    it.each(cases)('%s için null döndürür', (_label, value) => {
      expect(parsePositiveIntegerId(value)).toBeNull();
    });
  });
});
