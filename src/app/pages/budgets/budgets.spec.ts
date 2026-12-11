import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Budgets } from './budgets';
import { BudgetService } from '../../services/budget-service';
import { TransactionService } from '../../services/transaction-service';
import { ToastService } from '../../services/toast-service';
import { getCurrentMonth } from '../../utils/date.utils';
import { STORAGE_KEYS } from '../../constants/storage-keys';

import { registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';

registerLocaleData(localeTr);
// Test isolation: her test temiz storage ile başlar ve mock verileri yükler.
beforeEach(() => {
  localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
  localStorage.removeItem(STORAGE_KEYS.BUDGETS);
  localStorage.removeItem(STORAGE_KEYS.GOALS);
});

describe('Budgets', () => {
  let fixture: ComponentFixture<Budgets>;
  let component: Budgets;
  let budgets: BudgetService;
  let transactions: TransactionService;
  let toast: ToastService;
  let router: Router;
  let dialog: HTMLDialogElement;

  function element<T extends HTMLElement>(selector: string): T {
    const result = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!result) throw new Error(`Element bulunamadı: ${selector}`);
    return result;
  }
  function cards(): HTMLElement[] {
    return Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.budget-card'),
    );
  }
  function summary(id: number) {
    const result = component.budgetSummaries().find((b) => b.id === id);
    if (!result) throw new Error(`Bütçe bulunamadı: ${id}`);
    return result;
  }
  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
  function changeMonth(value: string): void {
    const input = element<HTMLInputElement>('#selectedMonth');
    input.value = value;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
  }
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Budgets],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Budgets);
    component = fixture.componentInstance;
    budgets = fixture.debugElement.injector.get(BudgetService);
    transactions = fixture.debugElement.injector.get(TransactionService);
    toast = fixture.debugElement.injector.get(ToastService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await render();
    dialog = element<HTMLDialogElement>('dialog.modal');
    // jsdom ortamında native dialog API'sini fixture üzerinde taklit et.
    Object.defineProperties(dialog, {
      showModal: {
        configurable: true,
        writable: true,
        value: vi.fn(() => dialog.setAttribute('open', '')),
      },
      close: {
        configurable: true,
        writable: true,
        value: vi.fn(() => dialog.removeAttribute('open')),
      },
    });
  });
  afterEach(() => {
    toast?.dismiss();
    vi.restoreAllMocks();
  });

  it('should create', () => expect(component).toBeTruthy());
  it('should initialize with the current local month', () =>
    expect(component.selectedMonth()).toBe(getCurrentMonth()));
  it('should expose the service data', () => {
    expect(component.budgets()).toEqual(budgets.getAll());
    expect(component.transactions()).toEqual(transactions.getAll());
  });

  describe('Month filtering and calculations', () => {
    beforeEach(() => component.onMonthChange('2026-12'));
    it.each([
      ['2026-12', [1, 2, 3, 4]],
      ['2026-11', [5, 6]],
      ['2026-10', [7]],
      ['2030-01', []],
    ] as const)('should filter budgets for %s', (month, ids) => {
      component.onMonthChange(month);
      expect(component.monthlyBudgets().map((b) => b.id)).toEqual(ids);
      expect(component.budgetSummaries().map((b) => b.id)).toEqual(ids);
    });
    it.each(['', '2026-00', '2026-13', '2026-2', '26-12', '2026-12-01', 'abc'])(
      'should ignore invalid month %s',
      (month) => {
        component.onMonthChange(month);
        expect(component.selectedMonth()).toBe('2026-12');
      },
    );
    it.each([
      [1, 1250, 1750, (1250 / 3000) * 100, 'normal'],
      [2, 12000, 2000, (12000 / 14000) * 100, 'warning'],
      [3, 650, -150, 130, 'exceeded'],
      [4, 500, 1000, (500 / 1500) * 100, 'normal'],
    ] as const)(
      'should calculate December budget %i',
      (id, spent, remaining, percentage, status) => {
        const result = summary(id);
        expect(result).toMatchObject({ ...budgets.getById(id), spent, remaining, status });
        expect(result.percentage).toBeCloseTo(percentage, 8);
      },
    );
    it('should calculate November independently of December', () => {
      component.onMonthChange('2026-11');
      expect(summary(5)).toMatchObject({
        spent: 950,
        remaining: 1550,
        percentage: 38,
        status: 'normal',
      });
      expect(summary(6)).toMatchObject({
        spent: 800,
        remaining: 200,
        percentage: 80,
        status: 'normal',
      });
    });
    it('should calculate October rent', () => {
      component.onMonthChange('2026-10');
      expect(summary(7)).toMatchObject({ spent: 11000, remaining: 1000, status: 'warning' });
    });
    it.each([
      [1000, 65, 'normal'],
      [812.5, 80, 'normal'],
      [800, 81.25, 'warning'],
      [650, 100, 'warning'],
      [500, 130, 'exceeded'],
    ] as const)('should calculate status with a bills limit of %s', (limit, percentage, status) => {
      budgets.updateBudget(3, { category: 'bills', month: '2026-12', limit });
      expect(summary(3).percentage).toBeCloseTo(percentage, 8);
      expect(summary(3).status).toBe(status);
    });
    it('should include a zero-spend budget without division errors', () => {
      const added = budgets.addBudget({ category: 'education', month: '2026-12', limit: 2000 });
      expect(summary(added.id)).toMatchObject({
        spent: 0,
        remaining: 2000,
        percentage: 0,
        status: 'normal',
      });
    });
    it('should react to a new expense without a manual refresh', () => {
      transactions.addTransaction({
        type: 'expense',
        category: 'groceries',
        description: 'Ek market',
        date: '2026-12-15',
        amount: 1300,
      });
      expect(summary(1)).toMatchObject({
        spent: 2550,
        remaining: 450,
        percentage: 85,
        status: 'warning',
      });
    });
    it('should ignore income, other categories and other months', () => {
      transactions.addTransaction({
        type: 'income',
        category: 'salary',
        description: 'Ek maaş',
        date: '2026-12-15',
        amount: 9000,
      });
      transactions.addTransaction({
        type: 'expense',
        category: 'groceries',
        description: 'Kasım market',
        date: '2026-11-15',
        amount: 100,
      });
      transactions.addTransaction({
        type: 'expense',
        category: 'health',
        description: 'Sağlık',
        date: '2026-12-15',
        amount: 100,
      });
      expect(summary(1).spent).toBe(1250);
    });
    it('should react to transaction updates and deletion', () => {
      const added = transactions.addTransaction({
        type: 'expense',
        category: 'groceries',
        description: 'Ek market',
        date: '2026-12-15',
        amount: 200,
      });
      expect(summary(1).spent).toBe(1450);
      transactions.updateTransaction(added.id, {
        type: 'expense',
        category: 'groceries',
        description: 'Ek market',
        date: '2026-12-15',
        amount: 500,
      });
      expect(summary(1).spent).toBe(1750);
      transactions.deleteTransaction(added.id);
      expect(summary(1).spent).toBe(1250);
    });
    it('should remove a deleted budget but preserve its expenses', () => {
      const before = transactions.getAll();
      budgets.deleteBudget(1);
      expect(component.budgetSummaries().some((b) => b.id === 1)).toBe(false);
      expect(transactions.getAll()).toEqual(before);
    });
    it('should react to moving a budget to a different month', () => {
      budgets.updateBudget(1, { category: 'groceries', month: '2027-01', limit: 3000 });
      expect(component.monthlyBudgets().some((b) => b.id === 1)).toBe(false);
      component.onMonthChange('2027-01');
      expect(summary(1).spent).toBe(0);
    });
  });

  describe('Template and navigation', () => {
    beforeEach(async () => {
      component.onMonthChange('2026-12');
      await render();
    });
    it('should render four budget cards and a count', () => {
      expect(cards()).toHaveLength(4);
      expect(element('.budget-count').textContent).toContain('4 bütçe');
    });
    it('renders Turkish category titles without changing the category keys', () => {
      expect(
        cards().map((c) => c.querySelector('.budget-card__title')?.textContent?.trim()),
      ).toEqual(['Market', 'Kira', 'Faturalar', 'Ulaşım']);
      expect(component.budgetSummaries().map((b) => b.category)).toEqual([
        'groceries',
        'rent',
        'bills',
        'transportation',
      ]);
    });
    it('formats spent, limit, remaining and exceeded amounts exactly once', () => {
      const market = cards()[0];
      expect(market.querySelector('.budget-amount__value')?.textContent?.trim()).toBe('1.250,00 ₺');
      expect(market.querySelector('.budget-amount__limit')?.textContent?.trim()).toBe(
        '3.000,00 ₺ bütçe limiti',
      );
      expect(market.querySelector('.budget-remaining strong')?.textContent?.trim()).toBe(
        '1.750,00 ₺',
      );
      expect(cards()[2].querySelector('.budget-remaining strong')?.textContent?.trim()).toBe(
        '150,00 ₺',
      );
    });
    it('should show the correct status classes and warnings', () => {
      expect(cards()[0].classList.contains('budget-card--normal')).toBe(true);
      expect(cards()[1].classList.contains('budget-card--warning')).toBe(true);
      expect(cards()[2].classList.contains('budget-card--exceeded')).toBe(true);
      expect(cards()[1].textContent).toContain('Limite yaklaşılıyor');
      expect(cards()[2].textContent).toContain('Limit aşıldı');
      expect(cards()[0].querySelector('.budget-alert')).toBeNull();
    });
    it('should render actual percentage but clamp the visual progress to 100', () => {
      expect(cards()[2].querySelector<HTMLProgressElement>('progress')?.value).toBe(100);
      expect(cards()[2].querySelector('.budget-progress__info')?.textContent).toContain('%130');
      expect(cards()[2].querySelector('.budget-remaining')?.textContent).toContain('Aşılan tutar');
      expect(cards()[2].querySelector('.budget-remaining')?.textContent).toContain('150,00');
    });
    it('should show the reached-limit message at exactly 100 percent', async () => {
      budgets.updateBudget(3, { category: 'bills', month: '2026-12', limit: 650 });
      await render();
      expect(cards()[2].textContent).toContain('Limite ulaşıldı');
      expect(cards()[2].textContent).toContain('Bütçe limitine ulaştınız.');
    });
    it('should change month using the DOM input', () => {
      changeMonth('2026-11');
      expect(component.selectedMonth()).toBe('2026-11');
      expect(cards()).toHaveLength(2);
    });
    it('should restore the previous month when the input is cleared', () => {
      changeMonth('');
      expect(component.selectedMonth()).toBe('2026-12');
      expect(element<HTMLInputElement>('#selectedMonth').value).toBe('2026-12');
    });
    it('should display the empty state and keep one modal', async () => {
      component.onMonthChange('2030-01');
      await render();
      expect(cards()).toHaveLength(0);
      expect(element('.empty-state').textContent).toContain('Henüz bütçe bulunmuyor');
      expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-modal')).toHaveLength(1);
    });
    it('should navigate to add from the header button', () => {
      element<HTMLButtonElement>('.budgets-header .btn--primary').click();
      expect(router.navigate).toHaveBeenCalledWith(['/budgets/add']);
    });
    it('should navigate to add from the empty state', async () => {
      component.onMonthChange('2030-01');
      await render();
      element<HTMLButtonElement>('.empty-state .btn--primary').click();
      expect(router.navigate).toHaveBeenCalledWith(['/budgets/add']);
    });
    it('should navigate with the actual edit ID', () => {
      cards()[1].querySelector<HTMLButtonElement>('.btn--edit')!.click();
      expect(router.navigate).toHaveBeenCalledWith(['/budgets/edit', 2]);
    });
    it('should update displayed cards when service state changes', async () => {
      budgets.addBudget({ category: 'education', month: '2026-12', limit: 2000 });
      await render();
      expect(cards()).toHaveLength(5);
      expect(element('.budget-count').textContent).toContain('5 bütçe');
    });
  });

  describe('Delete confirmation', () => {
    beforeEach(async () => {
      component.onMonthChange('2026-12');
      await render();
    });
    it('should open the modal without deleting the budget', () => {
      cards()[0].querySelector<HTMLButtonElement>('.btn--delete')!.click();
      expect(component.pendingDeleteId).toBe(1);
      expect(dialog.open).toBe(true);
      expect(budgets.getById(1)).toBeDefined();
    });
    it('should ignore a second request while a deletion is pending', () => {
      component.onDeleteBudget(1);
      component.onDeleteBudget(2);
      expect(component.pendingDeleteId).toBe(1);
      expect(dialog.showModal).toHaveBeenCalledTimes(1);
    });
    it('should cancel and allow another deletion request', () => {
      component.onDeleteBudget(1);
      element<HTMLButtonElement>('.modal__cancel-button').click();
      expect(component.pendingDeleteId).toBeNull();
      expect(dialog.open).toBe(false);
      expect(budgets.getById(1)).toBeDefined();
      component.onDeleteBudget(2);
      expect(component.pendingDeleteId).toBe(2);
      expect(dialog.open).toBe(true);
    });
    it('should cancel a native Escape event without deleting', () => {
      component.onDeleteBudget(1);
      const event = new Event('cancel', { cancelable: true });
      dialog.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(component.pendingDeleteId).toBeNull();
      expect(dialog.open).toBe(false);
      expect(budgets.getById(1)).toBeDefined();
    });
    it('should delete only after confirming and update the DOM', async () => {
      const before = transactions.getAll();
      component.onDeleteBudget(1);
      element<HTMLButtonElement>('.modal__confirm-button').click();
      await render();
      expect(budgets.getById(1)).toBeUndefined();
      expect(component.pendingDeleteId).toBeNull();
      expect(dialog.open).toBe(false);
      expect(cards()).toHaveLength(3);
      expect(transactions.getAll()).toEqual(before);
      expect(toast.notification()).toMatchObject({
        type: 'success',
        message: 'Bütçe başarıyla silindi.',
      });
    });
    it('should handle confirmation without a pending ID', () => {
      const spy = vi.spyOn(budgets, 'deleteBudget');
      component.onConfirmDelete();
      expect(spy).not.toHaveBeenCalled();
      expect(toast.notification()).toBeNull();
    });
    it('should show an error when the selected budget no longer exists', () => {
      component.onDeleteBudget(999);
      element<HTMLButtonElement>('.modal__confirm-button').click();
      expect(component.pendingDeleteId).toBeNull();
      expect(toast.notification()).toMatchObject({
        type: 'error',
        message: 'Silinecek bütçe bulunamadı.',
      });
    });
    it('should not repeat a confirmed deletion', () => {
      const spy = vi.spyOn(budgets, 'deleteBudget');
      component.onDeleteBudget(1);
      element<HTMLButtonElement>('.modal__confirm-button').click();
      component.onConfirmDelete();
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });
});
