import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';

import { ToastService } from '../../services/toast-service';
import { BudgetService } from '../../services/budget-service';
import { TransactionService } from '../../services/transaction-service';

import { Budget, BudgetStatus, BudgetSummary } from '../../models/budget.model';

import { getCurrentMonth } from '../../utils/date.utils';
import { sumMoney } from '../../utils/money.utils';

import { Modal } from '../../components/modal/modal';

import { TryFormatPipe } from '../../pipes/try-format-pipe';
import { CategoryPipe } from '../../pipes/category-pipe';

import { MONTH_PATTERN } from '../../constants/validation';

@Component({
  imports: [Modal, DecimalPipe, TryFormatPipe, CategoryPipe],
  selector: 'app-budgets',
  styleUrl: './budgets.css',
  templateUrl: './budgets.html',
})
export class Budgets {
  readonly pageTitle: string = 'Bütçelerim';
  readonly pageDescription: string = 'Aylık harcama limitlerini belirle ve takip et.';

  private readonly budgetService = inject(BudgetService);
  private readonly transactionService = inject(TransactionService);
  private readonly router = inject(Router); // Sayfa yönlendirme
  private readonly toastService = inject(ToastService);

  readonly budgets = this.budgetService.budgets;
  readonly transactions = this.transactionService.transactions;

  readonly selectedMonth = signal<string>(getCurrentMonth());

  pendingDeleteId: number | null = null;

  private readonly deleteModal = viewChild.required<Modal>('deleteModal');

  onMonthChange(month: string): void {
    if (!MONTH_PATTERN.test(month)) return;

    this.selectedMonth.set(month);
  }

  readonly monthlyBudgets = computed<Budget[]>(() => {
    const month: string = this.selectedMonth();
    return this.budgets().filter((budget) => {
      return budget.month === month;
    });
  });

  readonly budgetSummaries = computed<BudgetSummary[]>(() => {
    return this.monthlyBudgets().map((budget) => {
      const matchingTransactions = this.transactions().filter((transaction) => {
        return (
          transaction.type === 'expense' &&
          transaction.category === budget.category &&
          transaction.date.startsWith(budget.month)
        );
      });

      const spent: number = sumMoney(matchingTransactions.map((transaction) => transaction.amount));

      const remaining: number = sumMoney([budget.limit, -spent]);

      const percentage: number = budget.limit > 0 ? (spent / budget.limit) * 100 : 0;

      let status: BudgetStatus;
      if (percentage > 100) status = 'exceeded';
      else if (percentage > 80) status = 'warning';
      else status = 'normal';

      const newBudget: BudgetSummary = {
        ...budget,
        spent,
        remaining,
        percentage,
        status,
      };

      return newBudget;
    });
  });

  onAddBudget(): void {
    void this.router.navigate(['/budgets/add']);
  }

  onEditBudget(id: number): void {
    void this.router.navigate(['/budgets/edit', id]);
  }

  onDeleteBudget(id: number): void {
    if (this.pendingDeleteId !== null) return;
    this.pendingDeleteId = id;
    this.deleteModal().open();
  }

  onConfirmDelete(): void {
    if (this.pendingDeleteId === null) return;
    const id = this.pendingDeleteId;
    this.pendingDeleteId = null;

    try {
      const isDeleted: boolean = this.budgetService.deleteBudget(id);

      if (isDeleted) {
        this.toastService.success('Bütçe başarıyla silindi.');
      } else {
        this.toastService.show('error', 'Silme işlemi başarısız', 'Silinecek bütçe bulunamadı.');
      }
    } catch (error: unknown) {
      console.error('Bütçe silinirken hata oluştu.', error);
      this.toastService.show(
        'error',
        'Silme işlemi başarısız',
        'Bütçe silinirken beklenmeyen bir hata oluştu.',
      );
    }
  }

  onCancelDelete(): void {
    this.pendingDeleteId = null;
  }
}
