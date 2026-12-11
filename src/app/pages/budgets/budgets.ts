import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { BudgetService } from '../../services/budget-service';
import { TransactionService } from '../../services/transaction-service';
import { Budget, BudgetStatus, BudgetSummary } from '../../models/budget.model';
import { getCurrentMonth } from '../../utils/date.utils';
import { Router } from '@angular/router';
import { ToastService } from '../../services/toast-service';
import { Modal } from '../../components/modal/modal';

import { DecimalPipe, registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';

import { TryFormatPipe } from '../../pipes/try-format-pipe';
import { CategoryPipe } from '../../pipes/category-pipe';

registerLocaleData(localeTr);

@Component({
  imports: [Modal, DecimalPipe, TryFormatPipe, CategoryPipe],
  selector: 'app-budgets',
  styleUrl: './budgets.css',
  templateUrl: './budgets.html',
})
export class Budgets {
  pageTitle: string = 'Bütçelerim';
  pageDescription: string = 'Aylık harcama limitlerini belirle ve takip et.';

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
    const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
    if (!monthPattern.test(month)) return;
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

      const spent: number = matchingTransactions.reduce((sum, transaction) => {
        return sum + transaction.amount;
      }, 0);

      const remaining: number = budget.limit - spent;
      const percentage: number = (spent / budget.limit) * 100;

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

    const isDeleted: boolean = this.budgetService.deleteBudget(id);

    if (isDeleted) {
      this.toastService.success('Bütçe başarıyla silindi.');
    } else {
      this.toastService.show('error', 'Silme işlemi başarısız', 'Silinecek bütçe bulunamadı.');
    }
  }

  onCancelDelete(): void {
    this.pendingDeleteId = null;
  }
}
