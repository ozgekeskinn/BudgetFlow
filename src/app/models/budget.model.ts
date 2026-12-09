import type { ExpenseCategory } from './transaction.model';

export interface Budget {
  id: number;
  category: ExpenseCategory;
  month: string;
  limit: number;
}

export type BudgetInput = Omit<Budget, 'id'>;

// Bütçe harcama durumu
export type BudgetStatus = 'normal' | 'warning' | 'exceeded';

export interface BudgetSummary extends Budget {
  spent: number;
  remaining: number; // Kalan bütçe
  percentage: number;
  status: BudgetStatus;
}
