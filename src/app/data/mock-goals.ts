import type { Goal } from '../models/goal.model';

export const MOCK_GOALS: Goal[] = [
  {
    id: 1,
    name: 'Yeni Bilgisayar',
    targetAmount: 30000,
    savedAmount: 18000,
  },
  {
    id: 2,
    name: 'Tatil',
    targetAmount: 20000,
    savedAmount: 5000,
  },
  {
    id: 3,
    name: 'Acil Durum Fonu',
    targetAmount: 15000,
    savedAmount: 15000,
  },
];
