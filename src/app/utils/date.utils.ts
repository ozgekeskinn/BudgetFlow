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

export function getLastThreeMonths(referenceMonth: string = getCurrentMonth()): string[] {
  const [year, month] = referenceMonth.split('-').map(Number);

  const months: string[] = [];

  for (let offset = 2; offset >= 0; offset--) {
    const date = new Date(year, month - 1 - offset, 1);

    const formattedMonth = String(date.getMonth() + 1).padStart(2, '0');

    months.push(`${date.getFullYear()}-${formattedMonth}`);
  }

  return months;
}
