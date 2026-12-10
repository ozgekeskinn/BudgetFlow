import { computed, Service, signal } from '@angular/core';
import type { Goal, GoalInput } from '../models/goal.model';
import { MOCK_GOALS } from '../data/mock-goals';

@Service()
export class GoalService {
  private readonly goalsState = signal<Goal[]>(structuredClone(MOCK_GOALS));

  readonly goals = computed<readonly Goal[]>(() => structuredClone(this.goalsState()));

  private nextId: number =
    this.goalsState().reduce((maxId, goal) => {
      return Math.max(maxId, goal.id);
    }, 0) + 1;

  getAll(): Goal[] {
    return structuredClone(this.goalsState());
  }

  getById(id: number): Goal | undefined {
    const goal = this.goalsState().find((goal) => goal.id === id);
    return goal ? structuredClone(goal) : undefined;
  }

  private validateGoal(data: GoalInput): void {
    if (data.name.trim() === '') throw new Error('Hedef adı boş bırakılamaz.');

    if (!Number.isFinite(data.targetAmount) || data.targetAmount <= 0)
      throw new Error('Hedef tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.');
  }

  addGoal(data: GoalInput): Goal {
    this.validateGoal(data);
    const newGoal: Goal = { ...data, name: data.name.trim(), id: this.nextId, savedAmount: 0 };
    this.goalsState.update((goals) => {
      return [...goals, newGoal];
    });

    this.nextId++;
    return structuredClone(newGoal);
  }

  updateGoal(id: number, data: GoalInput): Goal | undefined {
    const goalIndex: number = this.goalsState().findIndex((goal) => {
      return goal.id === id;
    });
    if (goalIndex < 0) return undefined;

    this.validateGoal(data);

    const existingGoal: Goal = this.goalsState()[goalIndex];
    if (data.targetAmount < existingGoal.savedAmount)
      throw new Error('Hedef tutarı mevcut birikim miktarından küçük olamaz.');

    const updatedGoal: Goal = {
      ...data,
      id: existingGoal.id,
      name: data.name.trim(),
      savedAmount: existingGoal.savedAmount,
    };

    this.goalsState.update((goals) => {
      return goals.map((goal, index) => {
        if (index === goalIndex) return updatedGoal;
        return goal;
      });
    });

    return structuredClone(updatedGoal);
  }

  deleteGoal(id: number): boolean {
    const goalExist = this.goalsState().some((goal) => {
      return goal.id === id;
    });
    if (!goalExist) return false;

    this.goalsState.update((goals) => {
      return goals.filter((goal) => goal.id !== id);
    });

    return true;
  }

  addSavings(id: number, amount: number): Goal | undefined {
    const goalIndex: number = this.goalsState().findIndex((goal) => {
      return goal.id === id;
    });
    if (goalIndex < 0) return undefined;

    if (!Number.isFinite(amount) || amount <= 0)
      throw new Error('Birikim tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.');

    const existingGoal: Goal = this.goalsState()[goalIndex];
    if (existingGoal.savedAmount >= existingGoal.targetAmount)
      throw new Error('Tamamlanmış hedefe birikim eklenemez.');

    const newSavedAmount: number = existingGoal.savedAmount + amount;
    if (newSavedAmount > existingGoal.targetAmount)
      throw new Error('Eklenen birikim hedef tutarını aşamaz.');

    const savedGoal: Goal = {
      ...existingGoal,
      savedAmount: newSavedAmount,
    };

    this.goalsState.update((goals) => {
      return goals.map((goal) => {
        if (goal.id === id) return savedGoal;
        return goal;
      });
    });

    return structuredClone(savedGoal);
  }
}
