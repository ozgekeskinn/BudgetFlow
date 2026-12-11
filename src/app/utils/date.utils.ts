import { DATE_PATTERN } from '../constants/validation';

export function getCurrentMonth(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const currentMonth = `${year}-${month}`;
  return currentMonth;
}

export function getDateValidationError(value: unknown): 'invalid-format' | 'invalid-date' | null {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) {
    return 'invalid-format';
  }

  const parsedDate = new Date(`${value}T00:00:00.000Z`);

  if (Number.isNaN(parsedDate.getTime())) {
    return 'invalid-date';
  }

  const normalizedDate: string = parsedDate.toISOString().slice(0, 10);

  if (normalizedDate !== value) {
    return 'invalid-date';
  }

  return null;
}
