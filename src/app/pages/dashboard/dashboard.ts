import { Component, computed, inject, signal } from '@angular/core';
import { TransactionService } from '../../services/transaction-service';
import type { Transaction } from '../../models/transaction.model';

import { TryFormatPipe } from '../../pipes/try-format-pipe';

import { MONTH_PATTERN } from '../../constants/validation';
import { DecimalPipe, DatePipe } from '@angular/common';

import { SummaryCard } from '../../components/summary-card/summary-card';

import { LucideTrendingUp, LucideTrendingDown, LucideWallet, LucidePercent } from '@lucide/angular';

import type { MonthlyFinancialSummary } from '../../models/financial-summary.model';

import { getCurrentMonth, getLastThreeMonths } from '../../utils/date.utils';
import { sumMoney } from '../../utils/money.utils';

import { GoalService } from '../../services/goal-service';

@Component({
  imports: [DecimalPipe, TryFormatPipe, SummaryCard, DatePipe],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  pageTitle: string = 'Dashboard';
  pageDescription: string = 'Finansal durumunu tek bir ekrandan takip et.';

  private readonly transactionService = inject(TransactionService);
  private readonly goalService = inject(GoalService);

  readonly goals = this.goalService.goals;
  readonly transactions = this.transactionService.transactions;
  readonly selectedMonth = signal<string>(getCurrentMonth());

  readonly incomeIcon = LucideTrendingUp;
  readonly expenseIcon = LucideTrendingDown;
  readonly balanceIcon = LucideWallet;
  readonly percentageIcon = LucidePercent;

  // Aylık işlemler
  readonly monthlyTransactions = computed<Transaction[]>(() => {
    const month: string = this.selectedMonth();
    return this.transactions().filter((transaction) => {
      return transaction.date.startsWith(month);
    });
  });

  // Toplam gelir
  readonly totalIncome = computed<number>(() => {
    return sumMoney(
      this.monthlyTransactions()
        .filter((transaction) => transaction.type === 'income')
        .map((transaction) => transaction.amount),
    );
  });

  // Toplam gider
  readonly totalExpense = computed<number>(() => {
    return sumMoney(
      this.monthlyTransactions()
        .filter((transaction) => transaction.type === 'expense')
        .map((transaction) => transaction.amount),
    );
  });

  // Kalan bakiye
  readonly balance = computed<number>(() => {
    return sumMoney([this.totalIncome(), -this.totalExpense()]);
  });

  readonly totalBalance = computed<number>(() => {
    return sumMoney(
      this.transactions().map((transaction) =>
        transaction.type === 'income' ? transaction.amount : -transaction.amount,
      ),
    );
  });

  readonly reservedSavings = computed<number>(() => {
    return sumMoney(this.goals().map((goal) => goal.savedAmount));
  });

  readonly spendableBalance = computed<number>(() => {
    return sumMoney([this.totalBalance(), -this.reservedSavings()]);
  });

  // Harcama oranı
  readonly expensePercentage = computed<number>(() => {
    const income = this.totalIncome();
    const expense = this.totalExpense();

    if (income === 0) return 0;

    return (expense / income) * 100;
  });

  readonly lastThreeMonthsSummary = computed<MonthlyFinancialSummary[]>(() => {
    const months = getLastThreeMonths(this.selectedMonth());

    const transactions = this.transactions();

    return months.map((month) => {
      const monthlyTransactions = transactions.filter((transaction) => {
        return transaction.date.startsWith(month);
      });

      const income = sumMoney(
        monthlyTransactions
          .filter((transaction) => transaction.type === 'income')
          .map((transaction) => transaction.amount),
      );

      const expense = sumMoney(
        monthlyTransactions
          .filter((transaction) => transaction.type === 'expense')
          .map((transaction) => transaction.amount),
      );

      return {
        month,
        income,
        expense,
        balance: sumMoney([income, -expense]),
      };
    });
  });

  readonly maximumAnalysisAmount = computed<number>(() => {
    const amounts = this.lastThreeMonthsSummary().flatMap((summary) => [
      summary.income,
      summary.expense,
    ]);

    return Math.max(1, ...amounts);
  });

  onMonthChange(month: string): void {
    if (!MONTH_PATTERN.test(month)) return;
    this.selectedMonth.set(month);
  }
}
