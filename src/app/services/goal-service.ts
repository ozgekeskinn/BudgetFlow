import { computed, Service, inject } from '@angular/core';
import type { Goal, GoalInput } from '../models/goal.model';
import { FinanceDataService } from './finance-data-service';

import { sumMoney } from '../utils/money.utils';

@Service()
export class GoalService {
  private readonly financeData = inject(FinanceDataService);

  readonly goals = computed<readonly Goal[]>(() => structuredClone(this.financeData.data().goals));

  getAll(): Goal[] {
    return structuredClone(this.financeData.data().goals);
  }

  getById(id: number): Goal | undefined {
    const goal = this.goals().find((item) => item.id === id);
    return goal === undefined ? undefined : structuredClone(goal);
  }

  private validateGoal(data: GoalInput): void {
    if (data.name.trim() === '') throw new Error('Hedef adı boş bırakılamaz.');
    if (!Number.isFinite(data.targetAmount) || data.targetAmount <= 0) {
      throw new Error('Hedef tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.');
    }
  }

  addGoal(data: GoalInput): Goal {
    this.validateGoal(data);
    const nextId =
      this.financeData.data().goals.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
    const newGoal: Goal = { ...data, name: data.name.trim(), id: nextId, savedAmount: 0 };
    this.financeData.update((finance) => ({
      ...finance,
      goals: [...finance.goals, newGoal],
    }));
    return structuredClone(newGoal);
  }

  updateGoal(id: number, data: GoalInput): Goal | undefined {
    const existingGoal = this.financeData.data().goals.find((item) => item.id === id);
    if (existingGoal === undefined) return undefined;
    this.validateGoal(data);
    if (data.targetAmount < existingGoal.savedAmount) {
      throw new Error('Hedef tutarı mevcut birikim miktarından küçük olamaz.');
    }
    const updatedGoal: Goal = {
      ...data,
      id,
      name: data.name.trim(),
      savedAmount: existingGoal.savedAmount,
    };
    this.financeData.update((finance) => ({
      ...finance,
      goals: finance.goals.map((item) => (item.id === id ? updatedGoal : item)),
    }));
    return structuredClone(updatedGoal);
  }

  deleteGoal(id: number): boolean {
    if (!this.financeData.data().goals.some((item) => item.id === id)) return false;
    this.financeData.update((finance) => ({
      ...finance,
      goals: finance.goals.filter((item) => item.id !== id),
    }));
    return true;
  }

  addSavings(id: number, amount: number): Goal | undefined {
    const existingGoal = this.financeData.data().goals.find((item) => item.id === id);
    if (existingGoal === undefined) return undefined;
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Birikim tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.');
    }
    if (existingGoal.savedAmount >= existingGoal.targetAmount) {
      throw new Error('Tamamlanmış hedefe birikim eklenemez.');
    }
    const newSavedAmount = sumMoney([existingGoal.savedAmount, amount]);
    if (newSavedAmount > existingGoal.targetAmount) {
      throw new Error('Eklenen birikim hedef tutarını aşamaz.');
    }

    const finance = this.financeData.data();

    const totalIncome = sumMoney(
      finance.transactions
        .filter((transaction) => transaction.type === 'income')
        .map((transaction) => transaction.amount),
    );

    const totalExpense = sumMoney(
      finance.transactions
        .filter((transaction) => transaction.type === 'expense')
        .map((transaction) => transaction.amount),
    );

    const totalSavings = sumMoney(finance.goals.map((goal) => goal.savedAmount));

    const availableBalance = sumMoney([totalIncome, -totalExpense, -totalSavings]);

    if (amount > availableBalance) throw new Error('Yeterli harcanabilir bakiyeniz bulunmuyor.');

    const savedGoal: Goal = { ...existingGoal, savedAmount: newSavedAmount };
    this.financeData.update((finance) => ({
      ...finance,
      goals: finance.goals.map((item) => (item.id === id ? savedGoal : item)),
    }));
    return structuredClone(savedGoal);
  }
}
