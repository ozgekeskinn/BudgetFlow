import { afterEach, describe, expect, it, vi } from 'vitest';
import { getCurrentMonth } from './date.utils';

describe('getCurrentMonth', () => {
  afterEach(() => vi.useRealTimers());

  it.each(Array.from({ length: 12 }, (_, month) => [month, `2026-${String(month + 1).padStart(2, '0')}`] as const))(
    'should format local month index %i as %s', (month, expected) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, month, 15, 12));
      expect(getCurrentMonth()).toBe(expected);
    },
  );
  it('should use the local month on the first day', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2027, 0, 1, 0, 0, 0));
    expect(getCurrentMonth()).toBe('2027-01');
  });
  it('should use the local month on the last day', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 59));
    expect(getCurrentMonth()).toBe('2026-12');
  });
  it('should recalculate across a year boundary rather than cache the month', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 59));
    expect(getCurrentMonth()).toBe('2026-12');
    vi.setSystemTime(new Date(2027, 0, 1, 0, 0, 0));
    expect(getCurrentMonth()).toBe('2027-01');
  });
  it('should handle February in a leap year', () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date(2028, 1, 29, 12));
    expect(getCurrentMonth()).toBe('2028-02');
  });
});
