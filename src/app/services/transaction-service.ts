import { computed, Service, inject } from '@angular/core';
import { type Transaction, type TransactionInput } from '../models/transaction.model';
import { getDateValidationError } from '../utils/date.utils';
import { isIncomeCategory, isExpenseCategory } from '../utils/transaction.utils';
import { FinanceDataService } from './finance-data-service';

@Service()
export class TransactionService {
  private readonly financeData = inject(FinanceDataService);

  readonly transactions = computed<readonly Transaction[]>(() =>
    structuredClone(this.financeData.data().transactions),
  );

  getAll(): Transaction[] {
    return structuredClone(this.financeData.data().transactions);
  }

  getById(id: number): Transaction | undefined {
    const transaction = this.transactions().find((item) => item.id === id);
    return transaction === undefined ? undefined : structuredClone(transaction);
  }

  private validateTransaction(data: TransactionInput): void {
    if (data.description.trim() === '') {
      throw new Error('İşlem açıklaması boş bırakılamaz.');
    }
    if (!Number.isFinite(data.amount) || data.amount <= 0) {
      throw new Error('İşlem tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.');
    }
    if (data.type !== 'expense' && data.type !== 'income') {
      throw new Error('Geçersiz işlem türü.');
    }
    if (data.type === 'income' && !isIncomeCategory(data.category)) {
      throw new Error('Geçersiz gelir kategorisi.');
    }
    if (data.type === 'expense' && !isExpenseCategory(data.category)) {
      throw new Error('Geçersiz gider kategorisi.');
    }
    const dateError = getDateValidationError(data.date);
    if (dateError === 'invalid-format') {
      throw new Error('Tarih YYYY-MM-DD formatında olmalıdır.');
    }
    if (dateError === 'invalid-date') {
      throw new Error('Geçersiz işlem tarihi.');
    }
  }

  addTransaction(data: TransactionInput): Transaction {
    this.validateTransaction(data);
    const transactions = this.financeData.data().transactions;
    const nextId = transactions.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
    const newTransaction: Transaction = { ...data, id: nextId };

    this.financeData.update((finance) => ({
      ...finance,
      transactions: [...finance.transactions, newTransaction],
    }));
    return structuredClone(newTransaction);
  }

  updateTransaction(id: number, data: TransactionInput): Transaction | undefined {
    if (!this.financeData.data().transactions.some((item) => item.id === id)) {
      return undefined;
    }
    this.validateTransaction(data);
    const updatedTransaction: Transaction = { ...data, id };
    this.financeData.update((finance) => ({
      ...finance,
      transactions: finance.transactions.map((item) =>
        item.id === id ? updatedTransaction : item,
      ),
    }));
    return structuredClone(updatedTransaction);
  }

  deleteTransaction(id: number): boolean {
    if (!this.financeData.data().transactions.some((item) => item.id === id)) return false;
    this.financeData.update((finance) => ({
      ...finance,
      transactions: finance.transactions.filter((item) => item.id !== id),
    }));
    return true;
  }
}
