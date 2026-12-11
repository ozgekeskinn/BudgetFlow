import { Component, signal, inject, viewChild, computed } from '@angular/core';
import {
  INCOME_CATEGORIES,
  type Transaction,
  type TransactionCategory,
  type TransactionType,
  EXPENSE_CATEGORIES,
} from '../../models/transaction.model';
import { TransactionCard } from '../../components/transaction-card/transaction-card';
import { TransactionService } from '../../services/transaction-service';

import { Router } from '@angular/router';

import { Modal } from '../../components/modal/modal';
import { ToastService } from '../../services/toast-service';

import { CategoryPipe } from '../../pipes/category-pipe';

export type TransactionTypeFilter = 'all' | TransactionType;
export type TransactionCategoryFilter = 'all' | TransactionCategory;

@Component({
  imports: [TransactionCard, Modal, CategoryPipe],
  selector: 'app-transactions',
  styleUrl: './transactions.css',
  templateUrl: './transactions.html',
})
export class Transactions {
  pageTitle: string = 'İşlemlerim';
  pageDescription: string = 'Gelir ve gider kayıtlarını görüntüle ve yönet.';

  private readonly transactionService = inject(TransactionService);
  readonly transactions = this.transactionService.transactions;
  private readonly router = inject(Router);

  private readonly toastService = inject(ToastService);
  private readonly deleteModal = viewChild.required<Modal>('deleteModal');
  private selectedTransactionId: number | null = null;

  readonly selectedType = signal<TransactionTypeFilter>('all');
  readonly selectedCategory = signal<TransactionCategoryFilter>('all');

  readonly availableCategories = computed<readonly TransactionCategory[]>(() => {
    if (this.selectedType() === 'income') {
      return INCOME_CATEGORIES;
    }
    if (this.selectedType() === 'expense') {
      return EXPENSE_CATEGORIES;
    }
    return [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];
  });

  onCategoryChange(value: string): void {
    if (value === 'all') {
      this.selectedCategory.set('all');
      return;
    }

    const matchedCategory = this.availableCategories().find((category) => category === value);

    if (matchedCategory !== undefined) {
      this.selectedCategory.set(matchedCategory);
    }
  }

  onTypeChange(value: string): void {
    if (value === 'all' || value === 'income' || value === 'expense') {
      this.selectedType.set(value);

      const currentCategory = this.selectedCategory();

      if (currentCategory !== 'all' && !this.availableCategories().includes(currentCategory)) {
        this.selectedCategory.set('all');
      }
    }
  }

  readonly filteredTransactions = computed<Transaction[]>(() => {
    const selectedType = this.selectedType();
    const selectedCategory = this.selectedCategory();

    return this.transactions().filter((transaction) => {
      const matchesType: boolean = selectedType === 'all' || transaction.type === selectedType;

      const matchesCategory: boolean =
        selectedCategory === 'all' || transaction.category === selectedCategory;

      return matchesType && matchesCategory;
    });
  });

  readonly hasActiveFilters = computed<boolean>(() => {
    return this.selectedCategory() !== 'all' || this.selectedType() !== 'all';
  });

  resetFilters(): void {
    this.selectedCategory.set('all');
    this.selectedType.set('all');
  }

  async onEditTransaction(transactionId: number): Promise<void> {
    try {
      const navigationSucceeded: boolean = await this.router.navigate([
        '/transactions/edit',
        transactionId,
      ]);

      if (!navigationSucceeded) console.warn('Düzenleme sayfasına yönlendirme tamamlanamadı.');
    } catch (error: unknown) {
      console.error('Düzenleme sayfasına yönlendirme sırasında hata oluştu.', error);
    }
  }

  onDeleteTransaction(transactionId: number): void {
    if (this.selectedTransactionId !== null) return;
    this.selectedTransactionId = transactionId;
    this.deleteModal().open();
  }

  onConfirmDelete(): void {
    const transactionId: number | null = this.selectedTransactionId;
    if (transactionId === null) return;

    this.selectedTransactionId = null;

    try {
      const isDeleted = this.transactionService.deleteTransaction(transactionId);

      if (!isDeleted) {
        this.toastService.show('error', 'İşlem silinemedi!', 'Silinecek işlem bulunamadı.');
        return;
      }

      this.toastService.success('İşlem başarıyla silindi.');
    } catch (error: unknown) {
      console.error('İşlem silinirken hata oluştu.', error);

      this.toastService.show(
        'error',
        'İşlem silinemedi!',
        'Silme işlemi sırasında beklenmeyen bir hata oluştu.',
      );
    }
  }

  onCancelDelete(): void {
    this.selectedTransactionId = null;
  }
}
