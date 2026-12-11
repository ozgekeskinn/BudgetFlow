import { describe, expect, it } from 'vitest';
import { isRecord, isValidStoredArray, isValidStoredBudget, isValidStoredBudgetArray, isValidStoredGoal, isValidStoredTransaction } from './storage.utils';
import { MOCK_BUDGETS } from '../data/mock-budgets';
import { MOCK_GOALS } from '../data/mock-goals';
import { MOCK_TRANSACTIONS } from '../data/mock-transactions';

const transaction = MOCK_TRANSACTIONS[0];
const budget = MOCK_BUDGETS[0];
const goal = MOCK_GOALS[0];

describe('Storage validation utilities', () => {
  it.each([null, undefined, [], 1, 'text', false].map(value => ({ value })))('rejects a non-record: %j', ({ value }) => {
    expect(isRecord(value)).toBe(false);
  });
  it('accepts an object record', () => expect(isRecord({})).toBe(true));
  it('accepts all seeded data', () => {
    expect(isValidStoredArray(MOCK_TRANSACTIONS, isValidStoredTransaction)).toBe(true);
    expect(isValidStoredBudgetArray(MOCK_BUDGETS)).toBe(true);
    expect(isValidStoredArray(MOCK_GOALS, isValidStoredGoal)).toBe(true);
  });
  it.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, '1', NaN])('rejects invalid IDs: %j', id => {
    expect(isValidStoredTransaction({ ...transaction, id })).toBe(false);
    expect(isValidStoredBudget({ ...budget, id })).toBe(false);
    expect(isValidStoredGoal({ ...goal, id })).toBe(false);
  });
  it.each([0, -1, NaN, Infinity, '100', null])('rejects invalid positive amounts: %j', amount => {
    expect(isValidStoredTransaction({ ...transaction, amount })).toBe(false);
    expect(isValidStoredBudget({ ...budget, limit: amount })).toBe(false);
    expect(isValidStoredGoal({ ...goal, targetAmount: amount })).toBe(false);
  });
  it.each(['', '  ', null, 1])('rejects invalid text: %j', text => {
    expect(isValidStoredTransaction({ ...transaction, description: text })).toBe(false);
    expect(isValidStoredGoal({ ...goal, name: text })).toBe(false);
  });
  it.each(['2026-02-30', '2026-13-01', '2026-1-1', null])('rejects invalid transaction dates: %j', date => {
    expect(isValidStoredTransaction({ ...transaction, date })).toBe(false);
  });
  it.each(['2026-00', '2026-13', '2026-1', null])('rejects invalid budget months: %j', month => {
    expect(isValidStoredBudget({ ...budget, month })).toBe(false);
  });
  it('rejects unknown or incompatible transaction categories and types', () => {
    expect(isValidStoredTransaction({ ...transaction, category: 'rent' })).toBe(false);
    expect(isValidStoredTransaction({ ...transaction, type: 'expense' })).toBe(false);
    expect(isValidStoredTransaction({ ...transaction, type: 'transfer' })).toBe(false);
    expect(isValidStoredTransaction({ ...transaction, category: 'unknown' })).toBe(false);
  });
  it('rejects income categories in budgets', () => expect(isValidStoredBudget({ ...budget, category: 'salary' })).toBe(false));
  it.each([-1, Infinity, NaN, '10', goal.targetAmount + 1])('rejects invalid saved amounts: %j', savedAmount => {
    expect(isValidStoredGoal({ ...goal, savedAmount })).toBe(false);
  });
  it('accepts zero and exactly completed savings', () => {
    expect(isValidStoredGoal({ ...goal, savedAmount: 0 })).toBe(true);
    expect(isValidStoredGoal({ ...goal, savedAmount: goal.targetAmount })).toBe(true);
  });
  it('accepts empty arrays instead of restoring seed data', () => {
    expect(isValidStoredArray([], isValidStoredTransaction)).toBe(true);
    expect(isValidStoredBudgetArray([])).toBe(true);
    expect(isValidStoredArray([], isValidStoredGoal)).toBe(true);
  });
  it.each([null, {}, '[]', 0])('rejects non-array collections: %j', value => {
    expect(isValidStoredArray(value, isValidStoredTransaction)).toBe(false);
    expect(isValidStoredBudgetArray(value)).toBe(false);
  });
  it('rejects a collection containing a malformed record', () => {
    expect(isValidStoredArray([transaction, null], isValidStoredTransaction)).toBe(false);
    expect(isValidStoredArray([goal, {}], isValidStoredGoal)).toBe(false);
  });
  it('rejects duplicate IDs', () => {
    expect(isValidStoredArray([transaction, transaction], isValidStoredTransaction)).toBe(false);
    expect(isValidStoredArray([goal, goal], isValidStoredGoal)).toBe(false);
    expect(isValidStoredBudgetArray([budget, budget])).toBe(false);
  });
  it('rejects duplicate budget month/category pairs even with distinct IDs', () => {
    expect(isValidStoredBudgetArray([budget, { ...budget, id: 999 }])).toBe(false);
  });
  it('accepts the same category in different months', () => {
    expect(isValidStoredBudgetArray([budget, { ...budget, id: 999, month: '2027-01' }])).toBe(true);
  });
});
