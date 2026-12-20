import { computed, inject, Service, signal } from '@angular/core';

import type { Transaction } from '../models/transaction.model';
import type { Budget } from '../models/budget.model';
import type { Goal } from '../models/goal.model';

import { AuthService } from './auth-service';
import { StorageService } from './storage-service';
import { getUserFinanceKey } from '../constants/storage-keys';
import {
  isRecord,
  isValidStoredArray,
  isValidStoredTransaction,
  isValidStoredBudgetArray,
  isValidStoredGoal,
} from '../utils/storage.utils';

export interface FinanceData {
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
}

function emptyFinanceData(): FinanceData {
  return { transactions: [], budgets: [], goals: [] };
}

@Service()
export class FinanceDataService {
  private readonly authService = inject(AuthService);
  private readonly storageService = inject(StorageService);

  private readonly revision = signal(0);

  readonly data = computed<FinanceData>(() => {
    this.revision();
    const userId = this.authService.currentUserId();

    if (userId === null) return emptyFinanceData();

    const key = getUserFinanceKey(userId);
    const stored = this.storageService.get<unknown>(key);

    if (stored === null && !this.storageService.has(key)) return emptyFinanceData();

    if (
      !isRecord(stored) ||
      !isValidStoredArray(stored['transactions'], isValidStoredTransaction) ||
      !isValidStoredBudgetArray(stored['budgets']) ||
      !isValidStoredArray(stored['goals'], isValidStoredGoal)
    ) {
      throw new Error('Bu kullanıcıya ait finansal veri okunamadı veya bozulmuş.');
    }

    return {
      transactions: structuredClone(stored['transactions']),
      budgets: structuredClone(stored['budgets']),
      goals: structuredClone(stored['goals']),
    };
  });

  update(updater: (current: FinanceData) => FinanceData): void {
    const userId = this.authService.currentUserId();
    if (userId === null) throw new Error('Finansal işlem için giriş yapılmalıdır.');

    const next = updater(structuredClone(this.data()));
    this.storageService.set(getUserFinanceKey(userId), next);
    this.revision.update((value) => value + 1);
  }
}
