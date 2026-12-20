import { Component, inject, computed, viewChild, signal } from '@angular/core';
import { GoalService } from '../../services/goal-service';
import { GoalSummary } from '../../models/goal.model';
import { Router } from '@angular/router';
import { ToastService } from '../../services/toast-service';
import { Modal } from '../../components/modal/modal';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { positiveAmountValidator } from '../../validators/common.validators';

import { SummaryCard } from '../../components/summary-card/summary-card';
import {
  LucideTarget,
  LucideWallet,
  LucideCircleCheck,
  LucideCirclePlus,
  LucidePencil,
  LucideTrash2,
  LucidePlus,
  LucideCircleAlert,
} from '@lucide/angular';

import { TryFormatPipe } from '../../pipes/try-format-pipe';
import { DecimalPipe } from '@angular/common';

import { sumMoney } from '../../utils/money.utils';

@Component({
  imports: [
    Modal,
    ReactiveFormsModule,
    SummaryCard,
    LucideTarget,
    LucideCircleCheck,
    LucideCirclePlus,
    LucidePencil,
    LucideTrash2,
    LucidePlus,
    LucideCircleAlert,
    TryFormatPipe,
    DecimalPipe,
  ],
  selector: 'app-goals',
  styleUrl: './goals.css',
  templateUrl: './goals.html',
})
export class Goals {
  pageTitle: string = 'Finansal Hedefler';
  pageDescription: string = 'Birikim hedeflerini oluştur ve ilerlemeni takip et.';

  private readonly goalService = inject(GoalService);
  readonly goals = this.goalService.goals;

  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  readonly goalSummaries = computed<GoalSummary[]>(() => {
    return this.goals().map((goal) => {
      const remaining: number = Math.max(sumMoney([goal.targetAmount, -goal.savedAmount]), 0);

      const percentage: number = (goal.savedAmount / goal.targetAmount) * 100;
      const isCompleted: boolean = goal.savedAmount >= goal.targetAmount;

      return {
        ...goal,
        remaining,
        percentage,
        isCompleted,
      };
    });
  });

  readonly totalGoals = computed<number>(() => this.goals().length);

  readonly totalSavings = computed<number>(() => {
    return sumMoney(this.goals().map((goal) => goal.savedAmount));
  });

  readonly completedGoals = computed<number>(() => {
    return this.goalSummaries().filter((goal) => {
      return goal.isCompleted;
    }).length;
  });

  readonly completedGoalsLabel = computed<string>(() => {
    return `${this.completedGoals()} / ${this.totalGoals()}`;
  });

  pendingDeleteId: number | null = null;
  private readonly deleteModal = viewChild.required<Modal>('deleteModal');

  readonly activeSavingsGoalId = signal<number | null>(null);

  readonly savingsAmount = new FormControl<number | null>(null, {
    validators: [Validators.required, positiveAmountValidator],
  });

  readonly savingsError = signal<string | null>(null);

  readonly targetIcon = LucideTarget;
  readonly walletIcon = LucideWallet;
  readonly completedIcon = LucideCircleCheck;

  onAddGoal(): void {
    void this.router.navigate(['/goals/add']);
  }

  onEditGoal(id: number): void {
    void this.router.navigate(['/goals/edit', id]);
  }

  onDeleteGoal(id: number): void {
    if (this.pendingDeleteId !== null) return;
    this.pendingDeleteId = id;
    this.deleteModal().open();
  }

  onConfirmDelete(): void {
    if (this.pendingDeleteId === null) return;

    const id = this.pendingDeleteId;

    this.pendingDeleteId = null;

    try {
      const isDeleted = this.goalService.deleteGoal(id);

      if (!isDeleted) {
        this.toastService.show('error', 'Silme başarısız', 'Silinecek hedef bulunamadı.');

        return;
      }

      if (this.activeSavingsGoalId() === id) {
        this.onCancelSavings();
      }

      this.toastService.show('success', 'Silme başarılı', 'Hedef başarıyla silindi.');
    } catch (error: unknown) {
      console.error('Hedef silinirken hata oluştu.', error);

      this.toastService.show(
        'error',
        'Silme başarısız',
        'Hedef silinirken beklenmeyen bir hata oluştu.',
      );
    }
  }

  onCancelDelete(): void {
    this.pendingDeleteId = null;
  }

  onOpenSavings(id: number): void {
    const goal = this.goalService.getById(id);

    if (goal === undefined) {
      this.toastService.show('error', 'Hedef bulunamadı', 'Birikim eklenecek hedef bulunamadı.');
      return;
    }

    if (goal.savedAmount >= goal.targetAmount) {
      this.toastService.show(
        'warning',
        'Hedef tamamlandı',
        'Tamamlanmış hedefe birikim eklenemez.',
      );
      return;
    }

    this.activeSavingsGoalId.set(id);
    this.savingsAmount.reset();
    this.savingsError.set(null);
  }

  onCancelSavings(): void {
    this.activeSavingsGoalId.set(null);
    this.savingsAmount.reset();
    this.savingsError.set(null);
  }

  onSubmitSavings(): void {
    const id = this.activeSavingsGoalId();
    if (id === null) return;

    this.savingsError.set(null);
    if (this.savingsAmount.invalid) {
      this.savingsAmount.markAsTouched();
      this.toastService.show(
        'warning',
        'Geçersiz tutar',
        'Lütfen geçerli bir birikim tutarı giriniz.',
      );
      return;
    }

    const amount: number | null = this.savingsAmount.value;
    if (amount === null) return;

    try {
      const updatedGoal = this.goalService.addSavings(id, amount);
      if (updatedGoal === undefined) throw new Error('Birikim eklenecek hedef bulunamadı.');

      if (updatedGoal.savedAmount >= updatedGoal.targetAmount) {
        this.toastService.show(
          'success',
          'Hedef tamamlandı!',
          'Tebrikler! Birikim hedefine ulaştın.',
        );
      } else {
        this.toastService.show('success', 'Birikim eklendi', 'Birikim tutarı başarıyla eklendi.');
      }

      this.onCancelSavings();
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Birikim eklenirken beklenmeyen bir hata oluştu.';
      this.savingsError.set(message);
    }
  }
}
