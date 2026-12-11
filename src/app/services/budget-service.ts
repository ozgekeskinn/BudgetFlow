import { computed, inject, Service, signal, effect } from '@angular/core';
import type { Budget, BudgetInput } from '../models/budget.model';
import { MOCK_BUDGETS } from '../data/mock-budgets';
import { isExpenseCategory } from '../utils/transaction.utils';

import { StorageService } from './storage-service';
import { STORAGE_KEYS } from '../constants/storage-keys';
import { isValidStoredBudgetArray } from '../utils/storage.utils';

import { MONTH_PATTERN } from '../constants/validation';

@Service()
export class BudgetService {
  private readonly storageService = inject(StorageService);
  private persistenceEnabled: boolean = true;

  private readonly budgetsState = signal<Budget[]>(this.loadInitialBudgets());

  readonly budgets = computed<readonly Budget[]>(() => structuredClone(this.budgetsState()));

  private nextId: number =
    this.budgetsState().reduce((maxId, budget) => {
      return Math.max(maxId, budget.id);
    }, 0) + 1;

  constructor() {
    effect(() => {
      const budgets = this.budgetsState();
      this.saveBudgets(budgets);
    });
  }

  getAll(): Budget[] {
    return structuredClone(this.budgetsState());
  }

  getById(id: number): Budget | undefined {
    const budget = this.budgetsState().find((budget) => {
      return budget.id === id;
    });

    return budget ? structuredClone(budget) : undefined;
  }

  private validateBudget(data: BudgetInput, excludeId?: number): void {
    // Geçerli gider kategorisi
    if (!isExpenseCategory(data.category)) throw new Error('Geçersiz gider kategorisi.');

    // Bütçe limiti
    if (!Number.isFinite(data.limit) || data.limit <= 0)
      throw new Error('Bütçe limiti sıfırdan büyük ve geçerli bir sayı olmalıdır.');

    // Ay doğrulaması
    if (!MONTH_PATTERN.test(data.month)) {
      throw new Error('Ay YYYY-MM formatında olmalıdır.');
    }

    // Tekrarlanan bütçe kontrolü
    const isDuplicate: boolean = this.budgetsState().some((budget) => {
      return (
        budget.category === data.category && budget.month === data.month && budget.id !== excludeId
      );
    });
    if (isDuplicate)
      throw new Error('Bu kategori için seçilen ayda zaten bir bütçe bulunmaktadır.');
  }

  addBudget(data: BudgetInput): Budget {
    this.validateBudget(data);
    const newBudget: Budget = { ...data, id: this.nextId };
    this.budgetsState.update((budgets) => {
      return [...budgets, newBudget];
    });
    this.nextId++;
    return structuredClone(newBudget);
  }

  updateBudget(id: number, data: BudgetInput): Budget | undefined {
    const budgetIndex: number = this.budgetsState().findIndex((budget) => {
      return budget.id === id;
    });

    if (budgetIndex < 0) return undefined;

    this.validateBudget(data, id);

    const updatedBudget: Budget = { ...data, id };
    this.budgetsState.update((budgets) => {
      return budgets.map((budget, index) => {
        if (index === budgetIndex) return updatedBudget;
        return budget;
      });
    });

    return structuredClone(updatedBudget);
  }

  deleteBudget(id: number): boolean {
    const budgetExists: boolean = this.budgetsState().some((budget) => {
      return budget.id === id;
    });

    if (!budgetExists) return false;

    this.budgetsState.update((budgets) => {
      return budgets.filter((budget) => budget.id !== id);
    });

    return true;
  }

  private loadInitialBudgets(): Budget[] {
    try {
      const storedBudgets = this.storageService.get<unknown>(STORAGE_KEYS.BUDGETS);

      if (isValidStoredBudgetArray(storedBudgets)) {
        return storedBudgets;
      }

      if (this.storageService.has(STORAGE_KEYS.BUDGETS)) {
        this.persistenceEnabled = false;
        console.warn('Kayıtlı bütçe verileri geçersiz.');
      }
    } catch (error: unknown) {
      this.persistenceEnabled = false;
      console.error('Bütçe verileri okunamadı.', error);
    }
    return structuredClone(MOCK_BUDGETS);
  }

  private saveBudgets(budgets: Budget[]): void {
    if (!this.persistenceEnabled) return;
    try {
      this.storageService.set(STORAGE_KEYS.BUDGETS, budgets);
    } catch (error: unknown) {
      console.error('Bütçe verileri kaydedilemedi.', error);
    }
  }
}
