import { computed, isSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, beforeEach, it, expect } from 'vitest';
import { TransactionService } from './transaction-service';
import { MOCK_TRANSACTIONS } from '../data/mock-transactions';
import type { TransactionInput } from '../models/transaction.model';

describe('TransactionService', () => {
  let service: TransactionService;

  // Her testten önce yeni bir test ortamı hazırlanır.
  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TransactionService);
  });

  // SERVICE CREATION TEST
  // ST-01: Service başarıyla oluşturulabiliyor mu?
  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  // READ OPERATION TESTS
  // ST-02: Bütün başlangıç işlemleri getiriliyor mu?
  it('should return all transactions', () => {
    const transactions = service.getAll();

    expect(transactions).toHaveLength(12);
    expect(transactions).toEqual(MOCK_TRANSACTIONS);
  });

  // ST-03: ID ile doğru işlem bulunabiliyor mu?
  it('should return transaction by id', () => {
    const transaction = service.getById(5);

    expect(transaction).toBeDefined();
    expect(transaction?.id).toBe(5);
    expect(transaction?.description).toBe('Ev kirası');
    expect(transaction?.amount).toBe(12000);
    expect(transaction?.type).toBe('expense');
    expect(transaction?.category).toBe('rent');
  });

  // ST-04: Olmayan ID için undefined dönüyor mu?
  it('should return undefined for non-existing transaction', () => {
    const transaction = service.getById(999);
    expect(transaction).toBeUndefined();
  });

  // ENCAPSULATION AND DEEP COPY TESTS
  // ST-05: Dışarıya döndürülen diziden eleman silinmesi servisin orijinal dizisini etkilememeli.
  it('should protect the internal transaction array', () => {
    const transactions = service.getAll();
    transactions.pop();

    expect(transactions).toHaveLength(11);
    expect(service.getAll()).toHaveLength(12);
  });

  // ST-06: getAll() ile alınan bir nesnenin değiştirilmesi servisin içindeki orijinal nesneyi etkilememeli.
  it('should return deep copies of all transactions', () => {
    const transactions = service.getAll();
    const transaction = transactions.find((t) => t.id === 1);

    if (!transaction) {
      throw new Error('Transaction not found');
    }

    const originalAmount = transaction.amount;

    transaction.amount = 999999;

    expect(transaction.amount).toBe(999999);
    expect(service.getById(1)?.amount).toBe(originalAmount);
  });

  // ST-07: getById() ile alınan nesnenin değiştirilmesi servisin içindeki orijinal nesneyi etkilememeli.
  it('should return a deep copy of transaction by id', () => {
    const transaction = service.getById(5);

    if (!transaction) {
      throw new Error('Transaction not found');
    }

    const originalAmount = transaction.amount;

    transaction.amount = 999999;

    expect(transaction.amount).toBe(999999);
    expect(service.getById(5)?.amount).toBe(originalAmount);
  });

  // ST-08: Service içerisindeki veriler başlangıç mock verilerinden bağımsız olmalı.
  it('should initialize transactions independently from mock data', () => {
    const mockTransaction = MOCK_TRANSACTIONS.find((transaction) => transaction.id === 1);

    if (!mockTransaction) {
      throw new Error('Mock transaction not found');
    }

    const originalAmount = mockTransaction.amount;

    try {
      // Mock veri değiştirilir.
      mockTransaction.amount = 999999;

      // Service içerisindeki veri değişmemelidir.
      expect(service.getById(1)?.amount).toBe(originalAmount);
    } finally {
      // Diğer testlerin etkilenmemesi için mock veri her durumda eski haline döndürülür.
      mockTransaction.amount = originalAmount;
    }
  });

  // TEST DATA
  const validExpense: TransactionInput = {
    description: 'Market alışverişi',
    amount: 750,
    type: 'expense',
    category: 'groceries',
    date: '2026-12-06',
  };

  // CREATE TRANSACTION TESTS
  describe('Create Transaction', () => {
    // CT-01: Yeni işlem başarıyla oluşturulmalı.
    it('should create and store a new transaction', () => {
      const result = service.addTransaction(validExpense);

      expect(result).toEqual({
        ...validExpense,
        id: 13,
      });

      expect(service.getAll()).toHaveLength(13);
      expect(service.getById(13)).toEqual(result);
    });

    // ID değerleri sıralı ve benzersiz olmalı.
    it('should generate sequential and unique ids', () => {
      const first = service.addTransaction(validExpense);
      const second = service.addTransaction(validExpense);

      expect(first.id).toBe(13);
      expect(second.id).toBe(14);

      const ids = service.getAll().map((transaction) => transaction.id);

      expect(new Set(ids).size).toBe(ids.length);
      expect(service.getAll()).toHaveLength(14);
    });

    // Girdi ve dönen nesne servisi değiştirmemeli.
    it('should protect stored transactions from external mutations', () => {
      const input = { ...validExpense };
      const result = service.addTransaction(input);

      input.amount = 9999;
      result.amount = 8888;

      expect(service.getById(result.id)?.amount).toBe(750);
    });

    // Dışarıdan gönderilen ID kullanılmamalı.
    it('should always assign a system-generated id', () => {
      const input = {
        ...validExpense,
        id: 999,
      };

      const result = service.addTransaction(input);

      expect(result.id).toBe(13);
      expect(service.getById(999)).toBeUndefined();
    });

    // Ondalıklı tutar ve geçerli artık yıl kabul edilmeli.
    it('should accept fractional amounts and valid leap-year dates', () => {
      const result = service.addTransaction({
        ...validExpense,
        amount: 0.5,
        date: '2024-02-29',
      });

      expect(result.amount).toBe(0.5);
      expect(result.date).toBe('2024-02-29');
    });
  });

  // UPDATE TRANSACTION TESTS
  describe('Update Transaction', () => {
    // UT-01: Yalnızca hedef işlem güncellenmeli.
    it('should update only the selected transaction', () => {
      const before = service.getAll();
      const result = service.updateTransaction(2, validExpense);

      expect(result).toEqual({
        ...validExpense,
        id: 2,
      });

      expect(service.getById(2)).toEqual(result);
      expect(service.getAll()).toHaveLength(12);

      const otherTransactionsBefore = before.filter((transaction) => transaction.id !== 2);

      const otherTransactionsAfter = service.getAll().filter((transaction) => transaction.id !== 2);

      expect(otherTransactionsAfter).toEqual(otherTransactionsBefore);
    });

    // Olmayan kayıt güncellenememeli.
    it('should return undefined for a non-existing transaction', () => {
      const before = service.getAll();
      const result = service.updateTransaction(999, validExpense);

      expect(result).toBeUndefined();
      expect(service.getAll()).toEqual(before);
    });

    // İşlem türü değiştirilebilir ancak ID korunmalı.
    it('should allow valid type changes while preserving the id', () => {
      const input = {
        description: 'Freelance proje ödemesi',
        amount: 8500,
        type: 'income',
        category: 'freelance',
        date: '2026-12-06',
        id: 999,
      } as const;

      const result = service.updateTransaction(2, input);

      expect(result?.id).toBe(2);
      expect(result?.type).toBe('income');
      expect(result?.category).toBe('freelance');
      expect(result?.amount).toBe(8500);

      expect(service.getById(2)).toEqual(result);
      expect(service.getById(999)).toBeUndefined();
    });

    // Güncellenen nesne dışarıdan değiştirilememeli.
    it('should return an independent copy of the updated transaction', () => {
      const input = { ...validExpense };
      const result = service.updateTransaction(2, input);

      if (!result) {
        throw new Error('Transaction not found');
      }

      input.amount = 9999;
      result.amount = 8888;

      expect(service.getById(2)?.amount).toBe(750);
    });

    // Güncelleme işlemi ID sayacını etkilememeli.
    it('should not consume a new id during an update', () => {
      service.updateTransaction(2, validExpense);
      const result = service.addTransaction(validExpense);
      expect(result.id).toBe(13);
    });
  });

  // DELETE TRANSACTION TESTS
  describe('Delete Transaction', () => {
    // Hedef kayıt silinmeli, diğer kayıtlar korunmalı.
    it('should delete only the selected transaction', () => {
      const expectedTransactions = service.getAll().filter((transaction) => transaction.id !== 3);

      const result = service.deleteTransaction(3);

      expect(result).toBe(true);
      expect(service.getAll()).toHaveLength(11);
      expect(service.getById(3)).toBeUndefined();
      expect(service.getAll()).toEqual(expectedTransactions);
    });

    // Olmayan kayıt silinmemeli.
    it('should return false for a non-existing transaction', () => {
      const before = service.getAll();

      const result = service.deleteTransaction(999);

      expect(result).toBe(false);
      expect(service.getAll()).toEqual(before);
    });

    // Aynı kayıt ikinci kez silinememeli.
    it('should not delete the same transaction twice', () => {
      expect(service.deleteTransaction(3)).toBe(true);
      expect(service.deleteTransaction(3)).toBe(false);
      expect(service.getAll()).toHaveLength(11);
    });

    // Silinen ID yeniden kullanılmamalı.
    it('should not reuse deleted transaction ids', () => {
      const first = service.addTransaction(validExpense);
      expect(first.id).toBe(13);
      service.deleteTransaction(first.id);
      const second = service.addTransaction(validExpense);

      expect(second.id).toBe(14);
      expect(service.getById(13)).toBeUndefined();
    });

    // Bütün kayıtlar silinse bile sayaç korunmalı.
    it('should preserve the id sequence after deleting all transactions', () => {
      const transactions = service.getAll();

      transactions.forEach((transaction) => {
        service.deleteTransaction(transaction.id);
      });

      expect(service.getAll()).toHaveLength(0);

      const result = service.addTransaction(validExpense);

      expect(result.id).toBe(13);
      expect(service.getAll()).toHaveLength(1);
    });
  });

  // BUSINESS RULE TEST DATA
  const descriptionError = 'İşlem açıklaması boş bırakılamaz.';
  const amountError = 'İşlem tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.';
  const typeError = 'Geçersiz işlem türü.';
  const incomeCategoryError = 'Geçersiz gelir kategorisi.';
  const expenseCategoryError = 'Geçersiz gider kategorisi.';
  const dateFormatError = 'Tarih YYYY-MM-DD formatında olmalıdır.';
  const dateError = 'Geçersiz işlem tarihi.';

  const invalidCases: {
    name: string;
    data: unknown;
    message: string;
  }[] = [
    {
      name: 'empty description',
      data: { ...validExpense, description: '' },
      message: descriptionError,
    },
    {
      name: 'whitespace-only description',
      data: { ...validExpense, description: '   ' },
      message: descriptionError,
    },
    {
      name: 'zero amount',
      data: { ...validExpense, amount: 0 },
      message: amountError,
    },
    {
      name: 'negative amount',
      data: { ...validExpense, amount: -500 },
      message: amountError,
    },
    {
      name: 'NaN amount',
      data: { ...validExpense, amount: NaN },
      message: amountError,
    },
    {
      name: 'positive infinity amount',
      data: { ...validExpense, amount: Infinity },
      message: amountError,
    },
    {
      name: 'negative infinity amount',
      data: { ...validExpense, amount: -Infinity },
      message: amountError,
    },
    {
      name: 'string amount',
      data: { ...validExpense, amount: '750' },
      message: amountError,
    },
    {
      name: 'invalid transaction type',
      data: { ...validExpense, type: 'transfer' },
      message: typeError,
    },
    {
      name: 'expense category assigned to income',
      data: {
        ...validExpense,
        type: 'income',
        category: 'rent',
      },
      message: incomeCategoryError,
    },
    {
      name: 'income category assigned to expense',
      data: {
        ...validExpense,
        type: 'expense',
        category: 'salary',
      },
      message: expenseCategoryError,
    },
    {
      name: 'unknown category',
      data: { ...validExpense, category: 'unknown' },
      message: expenseCategoryError,
    },
    {
      name: 'empty date',
      data: { ...validExpense, date: '' },
      message: dateFormatError,
    },
    {
      name: 'invalid date format',
      data: { ...validExpense, date: '06/12/2026' },
      message: dateFormatError,
    },
    {
      name: 'invalid month',
      data: { ...validExpense, date: '2026-13-01' },
      message: dateError,
    },
    {
      name: 'invalid calendar day',
      data: { ...validExpense, date: '2026-02-30' },
      message: dateError,
    },
    {
      name: 'invalid non-leap-year date',
      data: { ...validExpense, date: '2026-02-29' },
      message: dateError,
    },
  ];

  // CREATE BUSINESS RULE TESTS
  describe('Create Business Rules', () => {
    for (const testCase of invalidCases) {
      it(`should reject ${testCase.name}`, () => {
        const before = service.getAll();

        const invalidData = testCase.data as TransactionInput;

        expect(() => {
          service.addTransaction(invalidData);
        }).toThrow(testCase.message);

        // Geçersiz işlem mevcut kayıtları değiştirmemeli.
        expect(service.getAll()).toEqual(before);

        // Geçersiz işlem ID sayacını artırmamalı.
        const validResult = service.addTransaction(validExpense);

        expect(validResult.id).toBe(13);
      });
    }
  });

  // UPDATE BUSINESS RULE TESTS
  describe('Update Business Rules', () => {
    for (const testCase of invalidCases) {
      it(`should reject ${testCase.name}`, () => {
        const before = service.getAll();

        const invalidData = testCase.data as TransactionInput;

        expect(() => {
          service.updateTransaction(2, invalidData);
        }).toThrow(testCase.message);

        // Geçersiz güncelleme mevcut kayıtları değiştirmemeli.
        expect(service.getAll()).toEqual(before);

        // Geçersiz güncelleme ID sayacını etkilememeli.
        const validResult = service.addTransaction(validExpense);

        expect(validResult.id).toBe(13);
      });
    }
  });

  // BF-006.1: Public signal, CRUD reactivity and encapsulation.
  describe('Reactive transaction state', () => {
    it('should expose a read-only signal with all initial transactions', () => {
      expect(isSignal(service.transactions)).toBe(true);
      expect(service.transactions()).toEqual(MOCK_TRANSACTIONS);
      expect(service.transactions()).toHaveLength(12);
      expect(service.transactions).not.toHaveProperty('set');
      expect(service.transactions).not.toHaveProperty('update');
    });

    it('should cache the computed snapshot until the state changes', () => {
      const before = service.transactions();
      expect(service.transactions()).toBe(before);
      expect(service.getAll()).not.toBe(before);
      expect(service.transactions()).toBe(before);
    });

    it('should publish a new snapshot after adding a transaction', () => {
      const before = service.transactions();
      const created = service.addTransaction(validExpense);
      const after = service.transactions();
      expect(after).not.toBe(before);
      expect(after).toEqual([...before, created]);
      expect(before).toHaveLength(12);
      expect(service.transactions()).toBe(after);
    });

    it('should publish an updated snapshot without changing the previous snapshot', () => {
      const before = service.transactions();
      const updated = service.updateTransaction(2, validExpense);
      expect(updated).toBeDefined();
      const after = service.transactions();
      expect(after).not.toBe(before);
      expect(after.find(t => t.id === 2)).toEqual(updated);
      expect(before.find(t => t.id === 2)?.amount).toBe(1250);
      expect(after.filter(t => t.id !== 2)).toEqual(before.filter(t => t.id !== 2));
    });

    it('should publish a new snapshot after deleting a transaction', () => {
      const before = service.transactions();
      expect(service.deleteTransaction(2)).toBe(true);
      const after = service.transactions();
      expect(after).not.toBe(before);
      expect(after).toEqual(before.filter(t => t.id !== 2));
      expect(before.some(t => t.id === 2)).toBe(true);
    });

    it('should preserve the cached snapshot when update or delete finds no record', () => {
      const before = service.transactions();
      expect(service.updateTransaction(999, validExpense)).toBeUndefined();
      expect(service.deleteTransaction(999)).toBe(false);
      expect(service.transactions()).toBe(before);
    });

    it('should preserve the cached snapshot after failed validation', () => {
      const before = service.transactions();
      const invalid = { ...validExpense, amount: -1 };
      expect(() => service.addTransaction(invalid)).toThrow(amountError);
      expect(() => service.updateTransaction(2, invalid)).toThrow(amountError);
      expect(service.transactions()).toBe(before);
      expect(service.addTransaction(validExpense).id).toBe(13);
    });

    it('should isolate the internal state from changes to the public snapshot objects', () => {
      // The public computed snapshot is a cached clone, not a deeply immutable value.
      const snapshot = service.transactions();
      const item = snapshot.find(t => t.id === 1)!;
      const originalAmount = item.amount;
      item.amount = 999999;
      expect(service.getById(1)?.amount).toBe(originalAmount);
      expect(service.getAll().find(t => t.id === 1)?.amount).toBe(originalAmount);
      // A real state change regenerates the snapshot from the protected state.
      service.addTransaction(validExpense);
      expect(service.transactions().find(t => t.id === 1)?.amount).toBe(originalAmount);
    });

    it('should keep independent getAll results and CRUD return values isolated from the public snapshot', () => {
      const before = service.transactions();
      const copy = service.getAll();
      copy[0].amount = 999999;
      copy.pop();
      expect(service.transactions()).toBe(before);
      expect(before[0].amount).not.toBe(999999);
      expect(before).toHaveLength(12);
      const created = service.addTransaction(validExpense);
      created.amount = 999999;
      expect(service.transactions().find(t => t.id === created.id)?.amount).toBe(validExpense.amount);
      const updated = service.updateTransaction(created.id, { ...validExpense, amount: 900 })!;
      updated.amount = 1;
      expect(service.transactions().find(t => t.id === created.id)?.amount).toBe(900);
    });

    it('should automatically invalidate a dependent computed total after create, update and delete', () => {
      let runs = 0;
      const total = computed(() => {
        runs++;
        return service.transactions().reduce((sum, t) => sum + t.amount, 0);
      });
      expect(runs).toBe(0);
      const initial = total();
      expect(total()).toBe(initial);
      expect(runs).toBe(1);
      const created = service.addTransaction(validExpense);
      expect(runs).toBe(1);
      expect(total()).toBe(initial + 750);
      expect(runs).toBe(2);
      service.updateTransaction(created.id, { ...validExpense, amount: 1000 });
      expect(total()).toBe(initial + 1000);
      expect(runs).toBe(3);
      service.deleteTransaction(created.id);
      expect(total()).toBe(initial);
      expect(runs).toBe(4);
    });
  });
});
