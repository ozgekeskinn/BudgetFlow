import { TestBed } from '@angular/core/testing';
import { computed } from '@angular/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { GoalService } from './goal-service';
import { MOCK_GOALS } from '../data/mock-goals';
import type { GoalInput } from '../models/goal.model';

describe('GoalService', () => {
  let service: GoalService;
  const input: GoalInput = { name: 'Yeni hedef', targetAmount: 10000 };
  const nameError = 'Hedef adı boş bırakılamaz.';
  const targetError = 'Hedef tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.';
  const savingsError = 'Birikim tutarı sıfırdan büyük ve geçerli bir sayı olmalıdır.';
  const invalidAmounts = [0, -1, -1000, NaN, Infinity, -Infinity];

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GoalService);
  });

  it('should be created', () => expect(service).toBeTruthy());

  describe('Read operations and isolation', () => {
    it('should load all mock goals', () => {
      expect(service.getAll()).toEqual(MOCK_GOALS);
      expect(service.getAll()).toHaveLength(3);
    });
    it('should expose initial reactive state', () => expect(service.goals()).toEqual(MOCK_GOALS));
    it('should find a goal by ID', () => expect(service.getById(2)).toEqual(MOCK_GOALS[1]));
    it.each([0, -1, 999])('should return undefined for unknown ID %s', id => {
      expect(service.getById(id)).toBeUndefined();
    });
    it('should isolate getAll array and objects from internal state', () => {
      const copy = service.getAll();
      copy[0].savedAmount = 0;
      copy.pop();
      expect(service.getAll()).toEqual(MOCK_GOALS);
    });
    it('should isolate getById result from internal state', () => {
      const copy = service.getById(1)!;
      copy.name = 'Changed';
      expect(service.getById(1)?.name).toBe('Yeni Bilgisayar');
    });
    it('should isolate computed snapshot mutations from internal state', () => {
      // Computed snapshot cache itself is not deeply immutable.
      service.goals()[0].savedAmount = 0;
      expect(service.getById(1)?.savedAmount).toBe(18000);
    });
    it('should not mutate original mock data through CRUD', () => {
      const before = structuredClone(MOCK_GOALS);
      service.addGoal(input);
      service.updateGoal(1, { name: 'Updated', targetAmount: 40000 });
      service.addSavings(2, 1000);
      service.deleteGoal(3);
      expect(MOCK_GOALS).toEqual(before);
    });
  });

  describe('Create and validation', () => {
    it('should create a goal with next ID and zero savings', () => {
      const goal = service.addGoal(input);
      expect(goal).toEqual({ ...input, id: 4, savedAmount: 0 });
      expect(service.getById(4)).toEqual(goal);
      expect(service.getAll()).toHaveLength(4);
    });
    it('should trim the name', () => expect(service.addGoal({ ...input, name: '  Tatil  ' }).name).toBe('Tatil'));
    it('should accept a positive decimal target', () => expect(service.addGoal({ ...input, targetAmount: 0.01 }).targetAmount).toBe(0.01));
    it('should allow duplicate names as distinct goals', () => {
      const goal = service.addGoal({ ...input, name: 'Tatil' });
      expect(goal.id).toBe(4);
      expect(service.getAll().filter(g => g.name === 'Tatil')).toHaveLength(2);
    });
    it('should generate unique increasing IDs', () => {
      expect(service.addGoal(input).id).toBe(4);
      expect(service.addGoal(input).id).toBe(5);
    });
    it('should not reuse deleted IDs', () => {
      service.deleteGoal(3);
      const goal = service.addGoal(input);
      service.deleteGoal(goal.id);
      expect(service.addGoal(input).id).toBe(5);
    });
    it('should not consume an ID after validation fails', () => {
      expect(() => service.addGoal({ ...input, name: '' })).toThrow(nameError);
      expect(service.addGoal(input).id).toBe(4);
    });
    it.each(['', ' ', '\t\n'])('should reject blank name %j without mutation', name => {
      const before = service.getAll();
      expect(() => service.addGoal({ ...input, name })).toThrow(nameError);
      expect(service.getAll()).toEqual(before);
    });
    it.each(invalidAmounts)('should reject invalid target %s without mutation', targetAmount => {
      const before = service.getAll();
      expect(() => service.addGoal({ ...input, targetAmount })).toThrow(targetError);
      expect(service.getAll()).toEqual(before);
    });
    it('should isolate returned created goal', () => {
      const result = service.addGoal(input);
      result.savedAmount = 999;
      expect(service.getById(result.id)?.savedAmount).toBe(0);
    });
    it('should not alter input object during creation', () => {
      const data = { ...input, name: '  Tatil  ' };
      service.addGoal(data);
      expect(data.name).toBe('  Tatil  ');
      expect(data).not.toHaveProperty('id');
    });
  });

  describe('Update operations', () => {
    it('should update only the selected goal while preserving ID and savings', () => {
      const before = service.getAll();
      const updated = service.updateGoal(1, { name: '  Laptop  ', targetAmount: 40000 });
      expect(updated).toEqual({ id: 1, name: 'Laptop', targetAmount: 40000, savedAmount: 18000 });
      expect(service.getAll()).toEqual([updated, ...before.slice(1)]);
    });
    it('should return undefined when updating a missing goal', () => {
      const before = service.getAll();
      expect(service.updateGoal(999, input)).toBeUndefined();
      expect(service.getAll()).toEqual(before);
    });
    it.each(['', ' ', '\t\n'])('should reject blank updated name %j', name => {
      const before = service.getAll();
      expect(() => service.updateGoal(1, { name, targetAmount: 40000 })).toThrow(nameError);
      expect(service.getAll()).toEqual(before);
    });
    it.each(invalidAmounts)('should reject invalid updated target %s', targetAmount => {
      const before = service.getAll();
      expect(() => service.updateGoal(1, { ...input, targetAmount })).toThrow(targetError);
      expect(service.getAll()).toEqual(before);
    });
    it('should reject lowering target below existing savings', () => {
      const before = service.getAll();
      expect(() => service.updateGoal(1, { ...input, targetAmount: 17999 })).toThrow('Hedef tutarı mevcut birikim miktarından küçük olamaz.');
      expect(service.getAll()).toEqual(before);
    });
    it('should allow target equal to existing savings', () => {
      expect(service.updateGoal(1, { ...input, targetAmount: 18000 })).toMatchObject({ targetAmount: 18000, savedAmount: 18000 });
    });
    it('should allow reopening a completed goal by raising its target', () => {
      expect(service.updateGoal(3, { ...input, targetAmount: 20000 })).toMatchObject({ targetAmount: 20000, savedAmount: 15000 });
      expect(service.addSavings(3, 5000)?.savedAmount).toBe(20000);
    });
    it('should isolate returned updated goal', () => {
      const updated = service.updateGoal(1, { ...input, targetAmount: 40000 })!;
      updated.name = 'Changed';
      expect(service.getById(1)?.name).toBe(input.name);
    });
    it('should not consume an ID during update', () => {
      service.updateGoal(2, input);
      expect(service.addGoal(input).id).toBe(4);
    });
  });

  describe('Delete operations', () => {
    it('should delete exactly the matching goal', () => {
      expect(service.deleteGoal(2)).toBe(true);
      expect(service.getById(2)).toBeUndefined();
      expect(service.getAll().map(g => g.id)).toEqual([1, 3]);
    });
    it('should return false for missing ID without mutation', () => {
      const before = service.getAll();
      expect(service.deleteGoal(999)).toBe(false);
      expect(service.getAll()).toEqual(before);
    });
    it('should return false on repeated deletion', () => {
      expect(service.deleteGoal(2)).toBe(true);
      expect(service.deleteGoal(2)).toBe(false);
    });
    it('should support deleting all goals then creating another', () => {
      service.getAll().forEach(g => service.deleteGoal(g.id));
      expect(service.goals()).toEqual([]);
      expect(service.addGoal(input).id).toBe(4);
    });
  });

  describe('Savings and completion rules', () => {
    it('should add savings only to the selected goal', () => {
      const before = service.getAll();
      const updated = service.addSavings(1, 5000);
      expect(updated).toEqual({ ...before[0], savedAmount: 23000 });
      expect(service.getAll()).toEqual([updated, ...before.slice(1)]);
    });
    it('should accumulate multiple deposits', () => {
      service.addSavings(1, 1000);
      expect(service.addSavings(1, 2000)?.savedAmount).toBe(21000);
    });
    it('should start savings from zero for a new goal', () => {
      const goal = service.addGoal(input);
      expect(service.addSavings(goal.id, 100)?.savedAmount).toBe(100);
    });
    it('should accept an exactly representable decimal deposit', () => {
      expect(service.addSavings(1, 0.5)?.savedAmount).toBe(18000.5);
    });
    it('should accept exactly the remaining target amount', () => {
      expect(service.addSavings(1, 12000)?.savedAmount).toBe(30000);
    });
    it('should reject deposits after completion', () => {
      service.addSavings(1, 12000);
      expect(() => service.addSavings(1, 1)).toThrow('Tamamlanmış hedefe birikim eklenemez.');
      expect(service.getById(1)?.savedAmount).toBe(30000);
    });
    it('should reject deposit into initially completed goal', () => {
      expect(() => service.addSavings(3, 1)).toThrow('Tamamlanmış hedefe birikim eklenemez.');
    });
    it.each([12000.01, 15000])('should reject overshoot %s without mutation', amount => {
      const before = service.getAll();
      expect(() => service.addSavings(1, amount)).toThrow('Eklenen birikim hedef tutarını aşamaz.');
      expect(service.getAll()).toEqual(before);
    });
    it.each(invalidAmounts)('should reject invalid savings %s without mutation', amount => {
      const before = service.getAll();
      expect(() => service.addSavings(1, amount)).toThrow(savingsError);
      expect(service.getAll()).toEqual(before);
    });
    it('should return undefined for missing goal', () => {
      const before = service.getAll();
      expect(service.addSavings(999, 100)).toBeUndefined();
      expect(service.getAll()).toEqual(before);
    });
    it('should isolate returned saved goal', () => {
      const result = service.addSavings(1, 100)!;
      result.savedAmount = 0;
      expect(service.getById(1)?.savedAmount).toBe(18100);
    });
  });

  describe('Reactive state', () => {
    it('should update derived values on add, savings, update and delete', () => {
      const count = computed(() => service.goals().length);
      const savings = computed(() => service.goals().reduce((sum, g) => sum + g.savedAmount, 0));
      const completed = computed(() => service.goals().filter(g => g.savedAmount >= g.targetAmount).length);
      expect([count(), savings(), completed()]).toEqual([3, 38000, 1]);
      const goal = service.addGoal(input);
      expect([count(), savings(), completed()]).toEqual([4, 38000, 1]);
      service.addSavings(goal.id, 10000);
      expect([count(), savings(), completed()]).toEqual([4, 48000, 2]);
      service.updateGoal(goal.id, { ...input, targetAmount: 20000 });
      expect([count(), savings(), completed()]).toEqual([4, 48000, 1]);
      service.deleteGoal(goal.id);
      expect([count(), savings(), completed()]).toEqual([3, 38000, 1]);
    });
    it('should retain snapshot on failed operations', () => {
      const before = service.goals();
      expect(() => service.addSavings(1, 15000)).toThrow();
      expect(service.deleteGoal(999)).toBe(false);
      expect(service.goals()).toBe(before);
    });
    it('should return a new snapshot on successful mutation', () => {
      const before = service.goals();
      service.addSavings(1, 100);
      expect(service.goals()).not.toBe(before);
      expect(before[0].savedAmount).toBe(18000);
    });
  });
});
