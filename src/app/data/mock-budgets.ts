import type { Budget } from '../models/budget.model';

export const MOCK_BUDGETS: Budget[] = [
  {
    id: 1,
    category: 'groceries',
    month: '2026-12',
    limit: 3000,
  },
  {
    id: 2,
    category: 'rent',
    month: '2026-12',
    limit: 14000,
  },
  {
    id: 3,
    category: 'bills',
    month: '2026-12',
    limit: 500,
  },
  {
    id: 4,
    category: 'transportation',
    month: '2026-12',
    limit: 1500,
  },
  {
    id: 5,
    category: 'groceries',
    month: '2026-11',
    limit: 2500,
  },
  {
    id: 6,
    category: 'food',
    month: '2026-11',
    limit: 1000,
  },
  {
    id: 7,
    category: 'rent',
    month: '2026-10',
    limit: 12000,
  },
];
