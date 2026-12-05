import { Component, signal } from '@angular/core';
import {
  INCOME_CATEGORIES,
  type Transaction,
  type TransactionCategory,
  type TransactionType,
  EXPENSE_CATEGORIES,
} from '../../models/transaction.model';
import { MOCK_TRANSACTIONS } from '../../data/mock-transactions';
import { TransactionCard } from '../../components/transaction-card/transaction-card';

export type TransactionTypeFilter = 'all' | TransactionType;
export type TransactionCategoryFilter = 'all' | TransactionCategory;

@Component({
  imports: [TransactionCard],
  selector: 'app-transactions',
  styleUrl: './transactions.css',
  templateUrl: './transactions.html',
})
export class Transactions {
  pageTitle: string = 'İşlemlerim';
  pageDescription: string = 'Gelir ve gider kayıtlarını görüntüle ve yönet.';

  transactions: Transaction[] = [...MOCK_TRANSACTIONS];

  readonly selectedType = signal<TransactionTypeFilter>('all');
  readonly selectedCategory = signal<TransactionCategoryFilter>('all');

  get availableCategories(): readonly TransactionCategory[] {
    if (this.selectedType() === 'income') {
      return INCOME_CATEGORIES;
    }
    if (this.selectedType() === 'expense') {
      return EXPENSE_CATEGORIES;
    }
    return [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];
  }

  onCategoryChange(value: string): void {
    if (value === 'all') {
      this.selectedCategory.set('all');
      return;
    }

    const matchedCategory = this.availableCategories.find((category) => category === value);

    if (matchedCategory !== undefined) {
      this.selectedCategory.set(matchedCategory);
    }
  }

  onTypeChange(value: string): void {
    if (value === 'all' || value === 'income' || value === 'expense') {
      this.selectedType.set(value);

      const currentCategory = this.selectedCategory();

      if (currentCategory !== 'all' && !this.availableCategories.includes(currentCategory)) {
        this.selectedCategory.set('all');
      }
    }
  }
  get filteredTransactions(): Transaction[] {
    const selectedType = this.selectedType();
    const selectedCategory = this.selectedCategory();

    return this.transactions.filter((transaction) => {
      const matchesType: boolean = selectedType === 'all' || transaction.type === selectedType;

      const matchesCategory: boolean =
        selectedCategory === 'all' || transaction.category === selectedCategory;

      return matchesType && matchesCategory;
    });
  }

  get hasActiveFilters(): boolean {
    return this.selectedCategory() !== 'all' || this.selectedType() !== 'all';
  }

  resetFilters(): void {
    this.selectedCategory.set('all');
    this.selectedType.set('all');
  }
}
