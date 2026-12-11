import { computed, Service, signal, inject, effect } from '@angular/core';
import { MOCK_TRANSACTIONS } from '../data/mock-transactions';
import {
  type Transaction,
  type TransactionInput,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
} from '../models/transaction.model';

import { getDateValidationError } from '../utils/date.utils';

import { StorageService } from './storage-service';
import { STORAGE_KEYS } from '../constants/storage-keys';
import { isValidStoredArray, isValidStoredTransaction } from '../utils/storage.utils';

@Service()
export class TransactionService {
  private readonly storageService = inject(StorageService);
  private persistenceEnabled: boolean = true;

  private readonly transactionsState = signal<Transaction[]>(this.loadInitialTransactions());
  readonly transactions = computed<readonly Transaction[]>(() =>
    structuredClone(this.transactionsState()),
  );

  private nextId: number =
    this.transactionsState().reduce((maxId, transaction) => {
      return Math.max(maxId, transaction.id);
    }, 0) + 1;

  constructor() {
    effect(() => {
      const transactions = this.transactionsState();

      this.saveTransactions(transactions);
    });
  }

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

  private loadInitialTransactions(): Transaction[] {
    try {
      const storedTransactions = this.storageService.get<unknown>(STORAGE_KEYS.TRANSACTIONS);

      if (isValidStoredArray(storedTransactions, isValidStoredTransaction)) {
        return storedTransactions;
      }

      if (this.storageService.has(STORAGE_KEYS.TRANSACTIONS)) {
        this.persistenceEnabled = false;

        console.warn('Kayıtlı işlem verileri geçersiz.');
      }
    } catch (error: unknown) {
      this.persistenceEnabled = false;

      console.error('İşlem verileri okunamadı.', error);
    }

    return structuredClone(MOCK_TRANSACTIONS);
  }

  private saveTransactions(transactions: Transaction[]): void {
    if (!this.persistenceEnabled) return;

    try {
      this.storageService.set(STORAGE_KEYS.TRANSACTIONS, transactions);
    } catch (error: unknown) {
      console.error('İşlem verileri kaydedilemedi.', error);
    }
  }
}
