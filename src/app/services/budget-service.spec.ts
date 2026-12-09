import { TestBed } from '@angular/core/testing';
import { computed } from '@angular/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { BudgetService } from './budget-service';
import { TransactionService } from './transaction-service';
import { MOCK_BUDGETS } from '../data/mock-budgets';
import type { BudgetInput } from '../models/budget.model';

describe('BudgetService', () => {
  let service: BudgetService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(BudgetService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  const validBudget: BudgetInput = {
    category: 'health',
    month: '2026-12',
    limit: 2000,
  };

  const categoryError = 'Geçersiz gider kategorisi.';
  const limitError = 'Bütçe limiti sıfırdan büyük ve geçerli bir sayı olmalıdır.';
  const monthError = 'Ay YYYY-MM formatında olmalıdır.';
  const duplicateError = 'Bu kategori için seçilen ayda zaten bir bütçe bulunmaktadır.';

  function inputFor(id: number): BudgetInput {
    const budget = service.getById(id);
    if (!budget) throw new Error(`Test budget not found: ${id}`);
    return { category: budget.category, month: budget.month, limit: budget.limit };
  }

  describe('Read operations and data isolation', () => {
    it('should return all initial budgets', () => {
      expect(service.getAll()).toHaveLength(7);
      expect(service.getAll()).toEqual(MOCK_BUDGETS);
    });

    it('should return the budget matching its ID', () => {
      expect(service.getById(2)).toEqual({
        id: 2, category: 'rent', month: '2026-12', limit: 14000,
      });
    });

    it('should return undefined for a missing ID', () => {
      expect(service.getById(999)).toBeUndefined();
    });

    it('should isolate the internal array from getAll callers', () => {
      const copy = service.getAll();
      copy.pop();
      expect(copy).toHaveLength(6);
      expect(service.getAll()).toHaveLength(7);
    });

    it('should isolate the internal records from getAll callers', () => {
      const copy = service.getAll();
      copy[0].limit = -100;
      expect(service.getById(1)?.limit).toBe(3000);
    });

    it('should return an independent copy from getById', () => {
      const budget = service.getById(1)!;
      budget.limit = 99999;
      expect(service.getById(1)?.limit).toBe(3000);
    });

    it('should initialize state independently of the mock records', () => {
      const initial = MOCK_BUDGETS[0].limit;
      try {
        MOCK_BUDGETS[0].limit = 99999;
        expect(service.getById(1)?.limit).toBe(initial);
      } finally {
        MOCK_BUDGETS[0].limit = initial;
      }
    });

    it('should not modify mock data when performing CRUD operations', () => {
      const before = structuredClone(MOCK_BUDGETS);
      service.addBudget(validBudget);
      service.updateBudget(1, { ...inputFor(1), limit: 4000 });
      service.deleteBudget(2);
      expect(MOCK_BUDGETS).toEqual(before);
    });
  });

  describe('Create Budget', () => {
    it('should create and store a budget with the next ID', () => {
      const result = service.addBudget(validBudget);
      expect(result).toEqual({ ...validBudget, id: 8 });
      expect(service.getById(8)).toEqual(result);
      expect(service.getAll()).toHaveLength(8);
    });

    it('should generate sequential and unique IDs', () => {
      const first = service.addBudget(validBudget);
      const second = service.addBudget({ ...validBudget, month: '2027-01' });
      expect([first.id, second.id]).toEqual([8, 9]);
      const ids = service.getAll().map(budget => budget.id);
      expect(new Set(ids).size).toBe(ids.length);
    });

    it('should preserve all previous records when adding a budget', () => {
      const before = service.getAll();
      const result = service.addBudget(validBudget);
      expect(service.getAll()).toEqual([...before, result]);
    });

    it('should protect stored records from input and result mutations', () => {
      const input = { ...validBudget };
      const result = service.addBudget(input);
      input.limit = -1;
      result.limit = -2;
      expect(service.getById(result.id)?.limit).toBe(2000);
    });

    it('should override an externally supplied ID', () => {
      const input = { ...validBudget, id: 999 };
      const result = service.addBudget(input);
      expect(result.id).toBe(8);
      expect(service.getById(999)).toBeUndefined();
    });

    it('should accept positive fractional limits', () => {
      expect(service.addBudget({ ...validBudget, limit: 125.5 }).limit).toBe(125.5);
    });
  });

  describe('Update Budget', () => {
    it('should change only the selected budget and preserve its ID', () => {
      const before = service.getAll();
      const input = { ...inputFor(2), limit: 16000 };
      const updated = service.updateBudget(2, input);
      expect(updated).toEqual({ ...input, id: 2 });
      expect(service.getAll()).toEqual(before.map(b => b.id === 2 ? updated : b));
      expect(service.getAll()).toHaveLength(7);
    });

    it('should return undefined and preserve state for a missing ID', () => {
      const before = service.getAll();
      expect(service.updateBudget(999, validBudget)).toBeUndefined();
      expect(service.getAll()).toEqual(before);
    });

    it('should check existence before validating an update', () => {
      expect(service.updateBudget(999, { ...validBudget, limit: -1 })).toBeUndefined();
    });

    it('should allow changing the category and month to an unused combination', () => {
      const input: BudgetInput = { category: 'education', month: '2027-01', limit: 3500 };
      expect(service.updateBudget(1, input)).toEqual({ ...input, id: 1 });
      expect(service.getById(1)).toEqual({ ...input, id: 1 });
    });

    it('should protect the updated budget from input and result mutations', () => {
      const input = { ...inputFor(1), limit: 4000 };
      const result = service.updateBudget(1, input)!;
      input.limit = -1;
      result.limit = -2;
      expect(service.getById(1)?.limit).toBe(4000);
    });

    it('should ignore an external ID and not consume a new ID', () => {
      const input = { ...inputFor(1), limit: 4000, id: 999 };
      expect(service.updateBudget(1, input)?.id).toBe(1);
      expect(service.getById(999)).toBeUndefined();
      expect(service.addBudget(validBudget).id).toBe(8);
    });
  });

  describe('Delete Budget', () => {
    it('should remove only the requested budget', () => {
      const expected = service.getAll().filter(b => b.id !== 3);
      expect(service.deleteBudget(3)).toBe(true);
      expect(service.getById(3)).toBeUndefined();
      expect(service.getAll()).toEqual(expected);
    });

    it('should return false and preserve records for a missing ID', () => {
      const before = service.getAll();
      expect(service.deleteBudget(999)).toBe(false);
      expect(service.getAll()).toEqual(before);
    });

    it('should return false when deleting the same ID again', () => {
      expect(service.deleteBudget(3)).toBe(true);
      expect(service.deleteBudget(3)).toBe(false);
      expect(service.getAll()).toHaveLength(6);
    });

    it('should not reuse a deleted ID', () => {
      const first = service.addBudget(validBudget);
      expect(service.deleteBudget(first.id)).toBe(true);
      expect(service.addBudget(validBudget).id).toBe(9);
    });

    it('should keep the ID counter after deleting every budget', () => {
      for (const budget of service.getAll()) {
        expect(service.deleteBudget(budget.id)).toBe(true);
      }
      expect(service.getAll()).toEqual([]);
      expect(service.addBudget(validBudget).id).toBe(8);
    });

    it('should not delete or change any transactions when deleting a budget', () => {
      const transactionService = TestBed.inject(TransactionService);
      const before = transactionService.getAll();
      expect(service.deleteBudget(1)).toBe(true);
      expect(transactionService.getAll()).toEqual(before);
    });
  });

  // Runtime validations are also exercised with deliberately invalid TypeScript inputs.
  const invalidCases: { name: string; data: unknown; message: string }[] = [
    { name: 'income category', data: { ...validBudget, category: 'salary' }, message: categoryError },
    { name: 'unknown category', data: { ...validBudget, category: 'unknown' }, message: categoryError },
    { name: 'empty category', data: { ...validBudget, category: '' }, message: categoryError },
    { name: 'zero limit', data: { ...validBudget, limit: 0 }, message: limitError },
    { name: 'negative limit', data: { ...validBudget, limit: -100 }, message: limitError },
    { name: 'NaN limit', data: { ...validBudget, limit: NaN }, message: limitError },
    { name: 'positive infinity', data: { ...validBudget, limit: Infinity }, message: limitError },
    { name: 'negative infinity', data: { ...validBudget, limit: -Infinity }, message: limitError },
    { name: 'string limit', data: { ...validBudget, limit: '2000' }, message: limitError },
    { name: 'empty month', data: { ...validBudget, month: '' }, message: monthError },
    { name: 'month zero', data: { ...validBudget, month: '2026-00' }, message: monthError },
    { name: 'month thirteen', data: { ...validBudget, month: '2026-13' }, message: monthError },
    { name: 'unpadded month', data: { ...validBudget, month: '2026-2' }, message: monthError },
    { name: 'full date', data: { ...validBudget, month: '2026-12-05' }, message: monthError },
    { name: 'wrong separator', data: { ...validBudget, month: '2026/12' }, message: monthError },
    { name: 'short year', data: { ...validBudget, month: '26-12' }, message: monthError },
  ];

  describe('Create business rules', () => {
    for (const testCase of invalidCases) {
      it(`should reject ${testCase.name} without changing state or consuming an ID`, () => {
        const before = service.budgets();
        expect(() => service.addBudget(testCase.data as BudgetInput)).toThrow(testCase.message);
        expect(service.budgets()).toBe(before);
        expect(service.getAll()).toEqual(before);
        expect(service.addBudget(validBudget).id).toBe(8);
      });
    }
  });

  describe('Update business rules', () => {
    for (const testCase of invalidCases) {
      it(`should reject ${testCase.name} without changing state or consuming an ID`, () => {
        const before = service.budgets();
        expect(() => service.updateBudget(1, testCase.data as BudgetInput)).toThrow(testCase.message);
        expect(service.budgets()).toBe(before);
        expect(service.getAll()).toEqual(before);
        expect(service.addBudget(validBudget).id).toBe(8);
      });
    }
  });

  describe('Composite uniqueness (category + month)', () => {
    it('should reject a duplicate category and month without consuming an ID', () => {
      const before = service.budgets();
      expect(() => service.addBudget({ ...inputFor(1), limit: 4500 })).toThrow(duplicateError);
      expect(service.budgets()).toBe(before);
      expect(service.getAll()).toEqual(before);
      expect(service.addBudget(validBudget).id).toBe(8);
    });

    it('should allow the same category in another month', () => {
      const result = service.addBudget({ ...inputFor(1), month: '2027-01' });
      expect(result.category).toBe('groceries');
      expect(result.month).toBe('2027-01');
      expect(result.id).toBe(8);
    });

    it('should allow a different category in the same month', () => {
      expect(service.addBudget(validBudget)).toEqual({ ...validBudget, id: 8 });
    });

    it('should distinguish the same month in different years', () => {
      expect(service.addBudget({ ...inputFor(1), month: '2027-12' }).id).toBe(8);
    });

    it('should exclude the current budget when updating only its limit', () => {
      const input = { ...inputFor(1), limit: 5000 };
      expect(service.updateBudget(1, input)).toEqual({ ...input, id: 1 });
    });

    it('should permit an update with completely unchanged input', () => {
      const before = service.getById(1);
      expect(service.updateBudget(1, inputFor(1))).toEqual(before);
    });

    it('should reject a category change that conflicts with another budget', () => {
      const before = service.budgets();
      expect(() => service.updateBudget(1, { ...inputFor(1), category: 'rent' })).toThrow(duplicateError);
      expect(service.budgets()).toBe(before);
      expect(service.getAll()).toEqual(before);
    });

    it('should reject a month change that conflicts with another budget', () => {
      const before = service.budgets();
      expect(() => service.updateBudget(5, { ...inputFor(5), month: '2026-12' })).toThrow(duplicateError);
      expect(service.budgets()).toBe(before);
      expect(service.getAll()).toEqual(before);
    });

    it('should reject simultaneous changes of category and month that cause a conflict', () => {
      const before = service.budgets();
      expect(() => service.updateBudget(7, inputFor(1))).toThrow(duplicateError);
      expect(service.budgets()).toBe(before);
      expect(service.getAll()).toEqual(before);
      expect(service.addBudget(validBudget).id).toBe(8);
    });

    it('should detect duplicates against newly created budgets', () => {
      service.addBudget(validBudget);
      expect(() => service.addBudget(validBudget)).toThrow(duplicateError);
    });

    it('should release the old category-month pair after an update', () => {
      const original = inputFor(1);
      service.updateBudget(1, { ...original, month: '2027-01' });
      expect(service.addBudget(original).id).toBe(8);
    });

    it('should allow recreating a category-month pair after deletion with a fresh ID', () => {
      const original = inputFor(1);
      service.deleteBudget(1);
      expect(service.addBudget(original)).toEqual({ ...original, id: 8 });
    });
  });

  describe('Signals and reactive state', () => {
    it('should expose the initial records through the public signal', () => {
      expect(service.budgets()).toEqual(service.getAll());
      expect(service.budgets()).toHaveLength(7);
    });

    it('should not expose writable signal methods to consumers', () => {
      expect('set' in service.budgets).toBe(false);
      expect('update' in service.budgets).toBe(false);
    });

    it('should cache the computed result until state changes', () => {
      const before = service.budgets();
      expect(service.budgets()).toBe(before);
      service.getAll();
      service.getById(1);
      expect(service.budgets()).toBe(before);
    });

    it('should expose a new array after creation without mutating the previous array', () => {
      const before = service.budgets();
      const created = service.addBudget(validBudget);
      expect(service.budgets()).not.toBe(before);
      expect(before).toHaveLength(7);
      expect(service.budgets()).toEqual([...before, created]);
    });

    it('should expose an updated record without mutating previous computed data', () => {
      const before = service.budgets();
      service.updateBudget(1, { ...inputFor(1), limit: 4000 });
      expect(service.budgets()).not.toBe(before);
      expect(before.find(b => b.id === 1)?.limit).toBe(3000);
      expect(service.budgets().find(b => b.id === 1)?.limit).toBe(4000);
    });

    it('should expose a new array after deletion without mutating the previous array', () => {
      const before = service.budgets();
      service.deleteBudget(1);
      expect(service.budgets()).not.toBe(before);
      expect(before).toHaveLength(7);
      expect(service.budgets()).toEqual(before.filter(b => b.id !== 1));
    });

    it('should not invalidate computed data for an unsuccessful deletion or update', () => {
      const before = service.budgets();
      expect(service.deleteBudget(999)).toBe(false);
      expect(service.updateBudget(999, validBudget)).toBeUndefined();
      expect(service.budgets()).toBe(before);
    });

    it('should update a dependent computed count after create and delete', () => {
      const count = computed(() => service.budgets().length);
      expect(count()).toBe(7);
      const created = service.addBudget(validBudget);
      expect(count()).toBe(8);
      service.deleteBudget(created.id);
      expect(count()).toBe(7);
    });

    it('should update a dependent computed monthly total after all CRUD operations', () => {
      const total = computed(() => service.budgets()
        .filter(b => b.month === '2026-12')
        .reduce((sum, b) => sum + b.limit, 0));
      expect(total()).toBe(19000);
      const created = service.addBudget(validBudget);
      expect(total()).toBe(21000);
      service.updateBudget(created.id, { ...validBudget, limit: 2500 });
      expect(total()).toBe(21500);
      service.deleteBudget(created.id);
      expect(total()).toBe(19000);
    });

    it('should recompute derived monthly data when a budget moves to another month', () => {
      const count = computed(() => service.budgets().filter(b => b.month === '2026-12').length);
      expect(count()).toBe(4);
      service.updateBudget(1, { ...inputFor(1), month: '2027-01' });
      expect(count()).toBe(3);
    });

    it('should protect the internal state from mutations of the computed snapshot', () => {
      // A readonly array type does not make the Budget objects deeply immutable.
      // The computed snapshot is cached; this test checks internal state only.
      const snapshot = service.budgets();
      snapshot[0].limit = -100;
      expect(service.getById(1)?.limit).toBe(3000);
      expect(service.getAll()[0].limit).toBe(3000);
      service.addBudget(validBudget);
      expect(service.budgets()[0].limit).toBe(3000);
    });
  });
});
