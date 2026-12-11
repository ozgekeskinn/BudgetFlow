import { describe, expect, it } from 'vitest';
import { TryFormatPipe } from './try-format-pipe';

describe('TryFormatPipe', () => {
  const pipe = new TryFormatPipe();

  it('creates an instance', () => expect(pipe).toBeTruthy());

  it.each([
    [43500, '43.500,00 ₺'],
    [1500.5, '1.500,50 ₺'],
    [1234.567, '1.234,57 ₺'],
    [0, '0,00 ₺'],
    [-5900.01, '-5.900,01 ₺'],
    [0.01, '0,01 ₺'],
    [-0.5, '-0,50 ₺'],
    [999.999, '1.000,00 ₺'],
    [1000000, '1.000.000,00 ₺'],
    [1.234, '1,23 ₺'],
  ] as const)('formats %s as %s', (value, expected) => {
    expect(pipe.transform(value)).toBe(expected);
  });

  it.each([null, undefined, NaN, Infinity, -Infinity])('returns a placeholder for %s', value => {
    expect(pipe.transform(value)).toBe('—');
  });

  // Runtime inputs may violate the declared TypeScript contract.
  it.each(['1500', '', true, {}])('rejects non-number runtime input %s', value => {
    expect(pipe.transform(value as unknown as number)).toBe('—');
  });
});
