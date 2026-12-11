import type { TransactionCategory } from '../models/transaction.model';

export const CATEGORY_LABELS: Readonly<Record<TransactionCategory, string>> = {
  salary: 'Maaş',
  freelance: 'Freelance',
  investment: 'Yatırım',
  gift: 'Hediye',
  'other-income': 'Diğer Gelirler',

  groceries: 'Market',
  rent: 'Kira',
  bills: 'Faturalar',
  transportation: 'Ulaşım',
  food: 'Yeme İçme',
  health: 'Sağlık',
  education: 'Eğitim',
  shopping: 'Alışveriş',
  entertainment: 'Eğlence',
  'other-expense': 'Diğer Giderler',
};
