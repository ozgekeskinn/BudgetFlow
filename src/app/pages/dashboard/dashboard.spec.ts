import { registerLocaleData } from '@angular/common';
import localeTr from '@angular/common/locales/tr';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Dashboard } from './dashboard';
import { beforeEach, describe, expect, it } from 'vitest';
import { TransactionService } from '../../services/transaction-service';
import type { TransactionInput } from '../../models/transaction.model';
import { STORAGE_KEYS } from '../../constants/storage-keys';


registerLocaleData(localeTr);

// Test isolation: her test temiz storage ile başlar ve mock verileri yükler.
beforeEach(() => {
  localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
  localStorage.removeItem(STORAGE_KEYS.BUDGETS);
  localStorage.removeItem(STORAGE_KEYS.GOALS);
});


describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;
  let service: TransactionService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    service = fixture.debugElement.injector.get(TransactionService);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  // Sabit tarihler: testler çalıştırıldığı takvim ayına bağlı değildir.
  const income: TransactionInput = {
    description: 'Test geliri', amount: 1000, type: 'income',
    category: 'salary', date: '2027-01-15',
  };
  const expense: TransactionInput = {
    description: 'Test gideri', amount: 250, type: 'expense',
    category: 'groceries', date: '2027-01-16',
  };

  function selectMonth(month: string): void {
    component.onMonthChange(month);
  }

  function element<T extends HTMLElement = HTMLElement>(selector: string): T {
    const result = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!result) throw new Error(`Element not found: ${selector}`);
    return result;
  }

  function text(selector: string): string {
    return (element(selector).textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  function cardValue(kind: string): string {
    return text(`.dashboard__card--${kind} .summary-card__value`);
  }

  function changeMonthInDOM(month: string): void {
    const input = element<HTMLInputElement>('#dashboard-month');
    input.value = month;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
  }

  describe('Initial state and monthly filtering', () => {
    it('should initialize with the current local calendar month', () => {
      const today = new Date();
      const expected = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
      expect(component.selectedMonth()).toBe(expected);
    });

    it('should share the service signal rather than a one-time array snapshot', () => {
      expect(component.transactions).toBe(service.transactions);
      expect(component.transactions()).toEqual(service.getAll());
    });

    const months = [
      { month: '2026-10', ids: [10, 11, 12] },
      { month: '2026-11', ids: [7, 8, 9] },
      { month: '2026-12', ids: [1, 2, 3, 4, 5, 6] },
      { month: '2027-01', ids: [] },
    ];
    for (const { month, ids } of months) {
      it(`should select only the transactions for ${month}`, () => {
        selectMonth(month);
        expect(component.monthlyTransactions().map(t => t.id)).toEqual(ids);
        expect(component.monthlyTransactions().every(t => t.date.startsWith(month))).toBe(true);
        expect(service.getAll()).toHaveLength(12);
      });
    }

    it('should distinguish the same month in different years', () => {
      const added = service.addTransaction({ ...income, date: '2027-12-01' });
      selectMonth('2027-12');
      expect(component.monthlyTransactions()).toEqual([added]);
      selectMonth('2026-12');
      expect(component.monthlyTransactions()).toHaveLength(6);
    });

    it('should include the first and last day of the selected month only', () => {
      const first = service.addTransaction({ ...income, date: '2027-01-01' });
      const last = service.addTransaction({ ...expense, date: '2027-01-31' });
      service.addTransaction({ ...expense, date: '2026-12-31' });
      service.addTransaction({ ...expense, date: '2027-02-01' });
      selectMonth('2027-01');
      expect(component.monthlyTransactions()).toEqual([first, last]);
    });

    it('should accept a valid month without existing transactions', () => {
      selectMonth('2030-07');
      expect(component.selectedMonth()).toBe('2030-07');
      expect(component.monthlyTransactions()).toEqual([]);
    });

    for (const invalid of ['', '2026-1', '2026-00', '2026-13', '2026-12-01', '12/2026', 'abc', ' 2026-12']) {
      it(`should reject invalid month ${JSON.stringify(invalid)} and preserve the previous result`, () => {
        selectMonth('2026-11');
        const before = component.monthlyTransactions();
        component.onMonthChange(invalid);
        expect(component.selectedMonth()).toBe('2026-11');
        expect(component.monthlyTransactions()).toBe(before);
      });
    }

    it('should memoize the monthly result until a dependency changes', () => {
      selectMonth('2026-12');
      const before = component.monthlyTransactions();
      expect(component.monthlyTransactions()).toBe(before);
      selectMonth('2026-12');
      expect(component.monthlyTransactions()).toBe(before);
      selectMonth('2026-11');
      expect(component.monthlyTransactions()).not.toBe(before);
    });
  });

  describe('Financial calculations', () => {
    const cases = [
      { month: '2026-10', income: 34000, expense: 11600, balance: 22400, ratio: 11600 / 34000 * 100 },
      { month: '2026-11', income: 35000, expense: 1750, balance: 33250, ratio: 5 },
      { month: '2026-12', income: 43500, expense: 14400, balance: 29100, ratio: 14400 / 43500 * 100 },
      { month: '2027-01', income: 0, expense: 0, balance: 0, ratio: 0 },
    ];
    for (const expected of cases) {
      it(`should calculate all financial totals for ${expected.month}`, () => {
        selectMonth(expected.month);
        expect(component.totalIncome()).toBe(expected.income);
        expect(component.totalExpense()).toBe(expected.expense);
        expect(component.balance()).toBe(expected.balance);
        expect(component.expensePercentage()).toBeCloseTo(expected.ratio, 10);
      });
    }

    it('should preserve fractional amounts without rounding the calculation', () => {
      selectMonth('2027-01');
      service.addTransaction({ ...income, amount: 100.50 });
      service.addTransaction({ ...expense, amount: 10.25 });
      expect(component.totalIncome()).toBe(100.5);
      expect(component.totalExpense()).toBe(10.25);
      expect(component.balance()).toBe(90.25);
      expect(component.expensePercentage()).toBeCloseTo(10.25 / 100.5 * 100, 10);
    });

    it('should return a zero ratio for an income-only month', () => {
      selectMonth('2027-01');
      service.addTransaction(income);
      expect(component.totalIncome()).toBe(1000);
      expect(component.totalExpense()).toBe(0);
      expect(component.balance()).toBe(1000);
      expect(component.expensePercentage()).toBe(0);
    });

    it('should return the zero-income fallback without Infinity or NaN', () => {
      selectMonth('2027-01');
      service.addTransaction(expense);
      expect(component.totalIncome()).toBe(0);
      expect(component.totalExpense()).toBe(250);
      expect(component.balance()).toBe(-250);
      expect(component.expensePercentage()).toBe(0);
      expect(Number.isFinite(component.expensePercentage())).toBe(true);
    });

    it('should report exactly 100 percent and zero balance for equal totals', () => {
      selectMonth('2027-01');
      service.addTransaction(income);
      service.addTransaction({ ...expense, amount: 1000 });
      expect(component.balance()).toBe(0);
      expect(component.expensePercentage()).toBe(100);
    });

    it('should preserve negative balance and ratios above 100 percent', () => {
      selectMonth('2027-01');
      service.addTransaction(income);
      service.addTransaction({ ...expense, amount: 1500 });
      expect(component.balance()).toBe(-500);
      expect(component.expensePercentage()).toBe(150);
    });
  });

  describe('Reactive CRUD integration', () => {
    beforeEach(() => {
      selectMonth('2027-01');
      // İlk okumalar computed cache'ini oluşturur. Sonraki testler reaktiviteyi ölçer.
      expect(component.monthlyTransactions()).toEqual([]);
      expect(component.totalIncome()).toBe(0);
      expect(component.totalExpense()).toBe(0);
      expect(component.balance()).toBe(0);
      expect(component.expensePercentage()).toBe(0);
    });

    it('should recalculate immediately after an income is added', () => {
      const added = service.addTransaction(income);
      expect(component.monthlyTransactions()).toEqual([added]);
      expect(component.totalIncome()).toBe(1000);
      expect(component.balance()).toBe(1000);
    });

    it('should recalculate immediately after an expense is added', () => {
      service.addTransaction(income);
      expect(component.expensePercentage()).toBe(0);
      service.addTransaction(expense);
      expect(component.totalExpense()).toBe(250);
      expect(component.balance()).toBe(750);
      expect(component.expensePercentage()).toBe(25);
    });

    it('should ignore changes belonging to another month until that month is selected', () => {
      service.addTransaction({ ...income, date: '2027-02-01' });
      expect(component.monthlyTransactions()).toEqual([]);
      expect(component.balance()).toBe(0);
      selectMonth('2027-02');
      expect(component.totalIncome()).toBe(1000);
    });

    it('should recalculate when an existing transaction amount is updated', () => {
      service.addTransaction(income);
      const added = service.addTransaction(expense);
      expect(component.balance()).toBe(750);
      service.updateTransaction(added.id, { ...expense, amount: 400 });
      expect(component.totalExpense()).toBe(400);
      expect(component.balance()).toBe(600);
      expect(component.expensePercentage()).toBe(40);
    });

    it('should move updated transactions out of and into the selected month', () => {
      const added = service.addTransaction(income);
      expect(component.totalIncome()).toBe(1000);
      service.updateTransaction(added.id, { ...income, date: '2027-02-01' });
      expect(component.monthlyTransactions()).toEqual([]);
      expect(component.totalIncome()).toBe(0);
      service.updateTransaction(added.id, income);
      expect(component.monthlyTransactions()).toHaveLength(1);
      expect(component.totalIncome()).toBe(1000);
    });

    it('should recalculate both totals when a transaction changes type', () => {
      const added = service.addTransaction(income);
      expect(component.totalIncome()).toBe(1000);
      service.updateTransaction(added.id, expense);
      expect(component.totalIncome()).toBe(0);
      expect(component.totalExpense()).toBe(250);
      expect(component.balance()).toBe(-250);
    });

    it('should recalculate after deletion and reset when the month becomes empty', () => {
      const addedIncome = service.addTransaction(income);
      const addedExpense = service.addTransaction(expense);
      expect(component.balance()).toBe(750);
      expect(service.deleteTransaction(addedIncome.id)).toBe(true);
      expect(component.balance()).toBe(-250);
      expect(component.expensePercentage()).toBe(0);
      expect(service.deleteTransaction(addedExpense.id)).toBe(true);
      expect(component.monthlyTransactions()).toEqual([]);
      expect(component.totalIncome()).toBe(0);
      expect(component.totalExpense()).toBe(0);
      expect(component.balance()).toBe(0);
    });

    it('should preserve the cached result when an invalid operation is rejected', () => {
      service.addTransaction(income);
      const before = component.monthlyTransactions();
      expect(() => service.addTransaction({ ...expense, amount: 0 })).toThrow();
      expect(service.deleteTransaction(999)).toBe(false);
      expect(service.updateTransaction(999, expense)).toBeUndefined();
      expect(component.monthlyTransactions()).toBe(before);
      expect(component.balance()).toBe(1000);
    });

    it('should share changes across two dashboards while keeping their months independent', () => {
      const secondFixture = TestBed.createComponent(Dashboard);
      try {
        const second = secondFixture.componentInstance;
        second.onMonthChange('2027-02');
        expect(second.transactions).toBe(component.transactions);
        expect(second.totalIncome()).toBe(0);
        service.addTransaction(income);
        expect(component.totalIncome()).toBe(1000);
        expect(second.totalIncome()).toBe(0);
        second.onMonthChange('2027-01');
        expect(second.totalIncome()).toBe(1000);
        expect(component.selectedMonth()).toBe('2027-01');
      } finally {
        secondFixture.destroy();
      }
    });
  });

  describe('Three-month financial analysis', () => {
    it('should calculate the three monthly summaries from the mock transactions', () => {
      selectMonth('2026-12');
      expect(component.lastThreeMonthsSummary()).toEqual([
        { month: '2026-10', income: 34000, expense: 11600, balance: 22400 },
        { month: '2026-11', income: 35000, expense: 1750, balance: 33250 },
        { month: '2026-12', income: 43500, expense: 14400, balance: 29100 },
      ]);
      expect(component.maximumAnalysisAmount()).toBe(43500);
    });

    it('should handle year boundaries and empty months', () => {
      selectMonth('2027-01');
      expect(component.lastThreeMonthsSummary().map(summary => summary.month)).toEqual([
        '2026-11', '2026-12', '2027-01',
      ]);
      expect(component.lastThreeMonthsSummary()[2]).toEqual({
        month: '2027-01', income: 0, expense: 0, balance: 0,
      });
      selectMonth('2027-06');
      expect(component.lastThreeMonthsSummary().every(summary => summary.income === 0 && summary.expense === 0)).toBe(true);
      expect(component.maximumAnalysisAmount()).toBe(1);
    });

    it('should update analysis after adding, editing and deleting a transaction', () => {
      selectMonth('2027-03');
      const added = service.addTransaction(income);
      expect(component.lastThreeMonthsSummary()[0].income).toBe(1000);
      expect(component.maximumAnalysisAmount()).toBe(1000);
      service.updateTransaction(added.id, { ...income, amount: 2000, date: '2027-02-15' });
      expect(component.lastThreeMonthsSummary()[0].income).toBe(0);
      expect(component.lastThreeMonthsSummary()[1].income).toBe(2000);
      expect(component.maximumAnalysisAmount()).toBe(2000);
      service.deleteTransaction(added.id);
      expect(component.maximumAnalysisAmount()).toBe(1);
    });

    it('should render Turkish month labels and scale bars against a shared maximum', () => {
      changeMonthInDOM('2027-03');
      service.addTransaction(income);
      service.addTransaction(expense);
      fixture.detectChanges();
      const months = (fixture.nativeElement as HTMLElement).querySelectorAll('.analysis-month');
      expect(months).toHaveLength(3);
      expect(Array.from(months, month => month.querySelector('.analysis-month__title')?.textContent?.trim())).toEqual([
        'Ocak 2027', 'Şubat 2027', 'Mart 2027',
      ]);
      expect(element('.analysis-month:first-of-type .analysis-bar--income').style.width).toBe('100%');
      expect(element('.analysis-month:first-of-type .analysis-bar--expense').style.width).toBe('25%');
      expect(text('.analysis-month:first-of-type .analysis-month__balance')).toBe('Bakiye: 750,00 ₺');
    });
  });

  describe('Dashboard template integration', () => {
    beforeEach(() => {
      selectMonth('2026-12');
      fixture.detectChanges();
    });

    it('should render the page title, description and four summary cards', () => {
      expect(text('.page__title')).toBe(component.pageTitle);
      expect(text('.page__description')).toBe(component.pageDescription);
      expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-summary-card')).toHaveLength(4);
    });

    it('should render an accessible month input bound to the selected month', () => {
      const input = element<HTMLInputElement>('#dashboard-month');
      expect(input.type).toBe('month');
      expect(input.value).toBe('2026-12');
      expect(text('label[for="dashboard-month"]')).toBe('Seçili Ay');
    });

    it('should display all December totals using Turkish number formatting', () => {
      expect(text('.dashboard__count')).toBe('6 işlem bulundu.');
      expect(cardValue('income')).toBe('43.500,00 ₺');
      expect(cardValue('expense')).toBe('14.400,00 ₺');
      expect(cardValue('balance')).toBe('29.100,00 ₺');
      expect(cardValue('percentage')).toBe('%33,10');
    });

    it('should refresh the cards and count when the month input changes', () => {
      changeMonthInDOM('2026-11');
      expect(component.selectedMonth()).toBe('2026-11');
      expect(text('.dashboard__count')).toBe('3 işlem bulundu.');
      expect(cardValue('income')).toBe('35.000,00 ₺');
      expect(cardValue('expense')).toBe('1.750,00 ₺');
      expect(cardValue('balance')).toBe('33.250,00 ₺');
      expect(cardValue('percentage')).toBe('%5,00');
    });

    it('should restore the previous valid month when the input is cleared', () => {
      changeMonthInDOM('');
      expect(component.selectedMonth()).toBe('2026-12');
      expect(element<HTMLInputElement>('#dashboard-month').value).toBe('2026-12');
      expect(cardValue('income')).toBe('43.500,00 ₺');
    });

    it('should display a normal progress indicator and formatted spending footer', () => {
      const progress = element<HTMLProgressElement>('.dashboard__progress');
      expect(progress.max).toBe(100);
      expect(progress.value).toBeCloseTo(14400 / 43500 * 100, 8);
      expect(progress.getAttribute('aria-label')).toBe('Aylık harcama oranı');
      expect(progress.classList.contains('dashboard__progress--over')).toBe(false);
      expect(text('.dashboard__spending-percentage')).toBe('%33,10');
      expect(text('.dashboard__spending-footer')).toContain('Harcanan: 14.400,00 ₺');
      expect(text('.dashboard__spending-footer')).toContain('Kalan: 29.100,00 ₺');
    });

    it('should show zero totals and zero progress for an empty month', () => {
      changeMonthInDOM('2027-01');
      expect(text('.dashboard__count')).toBe('0 işlem bulundu.');
      expect(cardValue('income')).toBe('0,00 ₺');
      expect(cardValue('expense')).toBe('0,00 ₺');
      expect(cardValue('balance')).toBe('0,00 ₺');
      expect(cardValue('percentage')).toBe('%0,00');
      expect(element<HTMLProgressElement>('.dashboard__progress').value).toBe(0);
      expect((fixture.nativeElement as HTMLElement).querySelector('.dashboard__notice')).toBeNull();
    });

    it('should hide progress and explain undefined ratios when income is zero but expenses exist', () => {
      changeMonthInDOM('2027-01');
      service.addTransaction(expense);
      fixture.detectChanges();
      expect(cardValue('percentage')).toBe('—');
      expect(text('.dashboard__spending-percentage')).toBe('—');
      expect((fixture.nativeElement as HTMLElement).querySelector('.dashboard__progress')).toBeNull();
      expect(text('.dashboard__notice')).toContain('harcama oranı hesaplanamıyor');
      expect(element('.dashboard__card--balance .summary-card').getAttribute('data-color')).toBe('red');
    });

    it('should render the full percentage and warning for overspending', () => {
      changeMonthInDOM('2027-01');
      service.addTransaction(income);
      service.addTransaction({ ...expense, amount: 1500 });
      fixture.detectChanges();
      expect(cardValue('balance')).toBe('-500,00 ₺');
      expect(cardValue('percentage')).toBe('%150,00');
      expect(text('.dashboard__spending-percentage')).toBe('%150,00');
      expect(element('.dashboard__progress').classList.contains('dashboard__progress--over')).toBe(true);
      expect(text('.dashboard__notice')).toContain('harcamaların gelirlerini aşıyor');
      expect(element('.dashboard__card--balance .summary-card').getAttribute('data-color')).toBe('red');
    });

    it('should not mark exactly 100 percent as overspending', () => {
      changeMonthInDOM('2027-01');
      service.addTransaction(income);
      service.addTransaction({ ...expense, amount: 1000 });
      fixture.detectChanges();
      expect(cardValue('percentage')).toBe('%100,00');
      expect(element<HTMLProgressElement>('.dashboard__progress').value).toBe(100);
      expect(element('.dashboard__progress').classList.contains('dashboard__progress--over')).toBe(false);
      expect(element('.dashboard__card--balance .summary-card').getAttribute('data-color')).toBe('blue');
      expect((fixture.nativeElement as HTMLElement).querySelector('.dashboard__notice')).toBeNull();
    });

    it('should update the DOM after service CRUD without changing the selected month', () => {
      changeMonthInDOM('2027-01');
      service.addTransaction(income);
      const added = service.addTransaction(expense);
      fixture.detectChanges();
      expect(cardValue('balance')).toBe('750,00 ₺');
      expect(text('.dashboard__count')).toBe('2 işlem bulundu.');
      service.updateTransaction(added.id, { ...expense, amount: 500 });
      fixture.detectChanges();
      expect(cardValue('balance')).toBe('500,00 ₺');
      expect(cardValue('percentage')).toBe('%50,00');
      service.deleteTransaction(added.id);
      fixture.detectChanges();
      expect(cardValue('balance')).toBe('1.000,00 ₺');
      expect(text('.dashboard__count')).toBe('1 işlem bulundu.');
      expect(element<HTMLInputElement>('#dashboard-month').value).toBe('2027-01');
    });

    it('should remove negative and overspending styles when the balance recovers', () => {
      changeMonthInDOM('2027-01');
      service.addTransaction(income);
      const added = service.addTransaction({ ...expense, amount: 1500 });
      fixture.detectChanges();
      expect(element('.dashboard__progress').classList.contains('dashboard__progress--over')).toBe(true);
      service.updateTransaction(added.id, expense);
      fixture.detectChanges();
      expect(cardValue('balance')).toBe('750,00 ₺');
      expect(element('.dashboard__card--balance .summary-card').getAttribute('data-color')).toBe('blue');
      expect(element('.dashboard__progress').classList.contains('dashboard__progress--over')).toBe(false);
      expect((fixture.nativeElement as HTMLElement).querySelector('.dashboard__notice')).toBeNull();
    });
  });
});
