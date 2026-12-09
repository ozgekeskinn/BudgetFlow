import { Component, computed, inject, signal } from '@angular/core';
import { TransactionService } from '../../services/transaction-service';
import type { Transaction } from '../../models/transaction.model';

import { DecimalPipe, registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';

registerLocaleData(localeTr);

@Component({
  imports: [DecimalPipe],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  pageTitle: string = 'Dashboard';
  pageDescription: string = 'Finansal durumunu tek bir ekrandan takip et.';

  private readonly transactionService = inject(TransactionService);
  readonly transactions = this.transactionService.transactions;
  readonly selectedMonth = signal<string>(this.getCurrentMonth());

  // Aylık işlemler
  readonly monthlyTransactions = computed<Transaction[]>(() => {
    const month: string = this.selectedMonth();
    return this.transactions().filter((transaction) => {
      return transaction.date.startsWith(month);
    });
  });

  // Toplam gelir
  readonly totalIncome = computed<number>(() => {
    return this.monthlyTransactions()
      .filter((transaction) => transaction.type === 'income')
      .reduce((sum, transaction) => sum + transaction.amount, 0);
  });

  // Toplam gider
  readonly totalExpense = computed<number>(() => {
    return this.monthlyTransactions()
      .filter((transaction) => transaction.type === 'expense')
      .reduce((sum, transaction) => sum + transaction.amount, 0);
  });

  // Kalan bakiye
  readonly balance = computed<number>(() => {
    return this.totalIncome() - this.totalExpense();
  });

  // Harcama oranı
  readonly expensePercentage = computed<number>(() => {
    const income = this.totalIncome();
    const expense = this.totalExpense();

    if (income === 0) return 0;

    return (expense / income) * 100;
  });

  private getCurrentMonth(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const currentMonth = `${year}-${month}`;
    return currentMonth;
  }

  onMonthChange(month: string): void {
    const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
    if (!monthPattern.test(month)) return;
    this.selectedMonth.set(month);
  }
}
