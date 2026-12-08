import { POSITIVE_INTEGER_PATTERN } from '../constants/validation';

export function parsePositiveIntegerId(value: unknown): number | null {
  if (typeof value !== 'string') return null;

  if (!POSITIVE_INTEGER_PATTERN.test(value)) return null;

  const id: number = Number(value);

  if (!Number.isSafeInteger(id)) return null;

  if (id <= 0) return null;

  return id;
}
