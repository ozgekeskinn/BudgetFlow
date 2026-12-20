import { computed, inject, Service } from '@angular/core';
import type { Budget, BudgetInput } from '../models/budget.model';
import { isExpenseCategory } from '../utils/transaction.utils';
import { MONTH_PATTERN } from '../constants/validation';
import { FinanceDataService } from './finance-data-service';

@Service()
export class BudgetService {
  private readonly financeData = inject(FinanceDataService);

  readonly budgets = computed<readonly Budget[]>(() => structuredClone(this.financeData.data().budgets));

  getAll(): Budget[] {
    return structuredClone(this.financeData.data().budgets);
  }

  getById(id: number): Budget | undefined {
    const budget = this.budgets().find((item) => item.id === id);
    return budget === undefined ? undefined : structuredClone(budget);
  }

  private validateBudget(data: BudgetInput, excludeId?: number): void {
    if (!isExpenseCategory(data.category)) throw new Error('Geçersiz gider kategorisi.');
    if (!Number.isFinite(data.limit) || data.limit <= 0) {
      throw new Error('Bütçe limiti sıfırdan büyük ve geçerli bir sayı olmalıdır.');
    }
    if (!MONTH_PATTERN.test(data.month)) {
      throw new Error('Ay YYYY-MM formatında olmalıdır.');
    }
    const isDuplicate = this.financeData.data().budgets.some((budget) =>
      budget.category === data.category && budget.month === data.month && budget.id !== excludeId,
    );
    if (isDuplicate) {
      throw new Error('Bu kategori için seçilen ayda zaten bir bütçe bulunmaktadır.');
    }
  }

  addBudget(data: BudgetInput): Budget {
    this.validateBudget(data);
    const nextId = this.financeData.data().budgets.reduce(
      (maxId, item) => Math.max(maxId, item.id), 0,
    ) + 1;
    const newBudget: Budget = { ...data, id: nextId };
    this.financeData.update((finance) => ({
      ...finance,
      budgets: [...finance.budgets, newBudget],
    }));
    return structuredClone(newBudget);
  }

  updateBudget(id: number, data: BudgetInput): Budget | undefined {
    if (!this.financeData.data().budgets.some((item) => item.id === id)) return undefined;
    this.validateBudget(data, id);
    const updatedBudget: Budget = { ...data, id };
    this.financeData.update((finance) => ({
      ...finance,
      budgets: finance.budgets.map((item) => item.id === id ? updatedBudget : item),
    }));
    return structuredClone(updatedBudget);
  }

  deleteBudget(id: number): boolean {
    if (!this.financeData.data().budgets.some((item) => item.id === id)) return false;
    this.financeData.update((finance) => ({
      ...finance,
      budgets: finance.budgets.filter((item) => item.id !== id),
    }));
    return true;
  }
}
