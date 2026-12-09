import { computed, Service, signal } from '@angular/core';
import { MOCK_TRANSACTIONS } from '../data/mock-transactions';
import {
  type Transaction,
  type TransactionInput,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
} from '../models/transaction.model';
import { DATE_PATTERN } from '../constants/validation';

@Service()
export class TransactionService {
  private readonly transactionsState = signal<Transaction[]>(structuredClone(MOCK_TRANSACTIONS));
  readonly transactions = computed<readonly Transaction[]>(() =>
    structuredClone(this.transactionsState()),
  );

  private nextId: number =
    this.transactionsState().reduce((maxId, transaction) => {
      return Math.max(maxId, transaction.id);
    }, 0) + 1;

  getAll(): Transaction[] {
    return structuredClone(this.transactionsState());
  }

  getById(id: number): Transaction | undefined {
    const transaction = this.transactionsState().find((transaction) => transaction.id === id);

    return transaction !== undefined ? structuredClone(transaction) : undefined;
  }

  private validateTransaction(data: TransactionInput): void {
    if (data.description.trim() === '') throw new Error('İşlem açıklaması boş bırakılamaz.');

    if (!Number.isFinite(data.amount) || data.amount <= 0)
      throw new Error('İşlem tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.');

    if (data.type !== 'expense' && data.type !== 'income') throw new Error('Geçersiz işlem türü.');

    if (data.type === 'income') {
      const isValidCategory: boolean = INCOME_CATEGORIES.some((category) => {
        return category === data.category;
      });

      if (!isValidCategory) {
        throw new Error('Geçersiz gelir kategorisi.');
      }
    }

    if (data.type === 'expense') {
      const isValidCategory: boolean = EXPENSE_CATEGORIES.some((category) => {
        return category === data.category;
      });

      if (!isValidCategory) {
        throw new Error('Geçersiz gider kategorisi.');
      }
    }

    // Tarih formatı doğrulaması
    if (!DATE_PATTERN.test(data.date)) {
      throw new Error('Tarih YYYY-MM-DD formatında olmalıdır.');
    }

    // String tarih değerini Date nesnesine dönüştür.
    const parsedDate = new Date(`${data.date}T00:00:00.000Z`);

    // Geçersiz Date nesnesi kontrolü
    if (Number.isNaN(parsedDate.getTime())) {
      throw new Error('Geçersiz işlem tarihi.');
    }

    // Tarihi tekrar YYYY-MM-DD formatına dönüştür.
    const normalizedDate: string = parsedDate.toISOString().slice(0, 10);

    // Tarihin dönüştürme sırasında değişip değişmediğini kontrol et.
    if (normalizedDate !== data.date) {
      throw new Error('Geçersiz işlem tarihi.');
    }
  }

  addTransaction(data: TransactionInput): Transaction {
    this.validateTransaction(data);

    const newTransaction: Transaction = { ...data, id: this.nextId };
    this.transactionsState.update((transactions) => {
      return [...transactions, newTransaction];
    });
    this.nextId++;

    return structuredClone(newTransaction);
  }

  updateTransaction(id: number, data: TransactionInput): Transaction | undefined {
    const transactionIndex: number = this.transactionsState().findIndex(
      (transaction) => transaction.id === id,
    );

    if (transactionIndex < 0) {
      return undefined;
    }

    this.validateTransaction(data);

    const updatedTransaction: Transaction = { ...data, id };

    this.transactionsState.update((transactions) => {
      return transactions.map((transaction, index) => {
        if (index === transactionIndex) return updatedTransaction;
        return transaction;
      });
    });

    return structuredClone(updatedTransaction);
  }

  deleteTransaction(id: number): boolean {
    const transactionExists: boolean = this.transactionsState().some((transaction) => {
      return transaction.id === id;
    });

    if (!transactionExists) return false;

    this.transactionsState.update((transactions) => {
      return transactions.filter((transaction) => transaction.id !== id);
    });
    return true;
  }
}
