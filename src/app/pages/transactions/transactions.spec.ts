import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Transactions } from './transactions';
import { TransactionService } from '../../services/transaction-service';
import { ToastService } from '../../services/toast-service';

import { INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../../models/transaction.model';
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

// Listing and filtering regression tests adapted to the reactive Signal API.
describe('Transactions - Listing and filtering', () => {
  let fixture: ComponentFixture<Transactions>;
  let component: Transactions;
  let service: TransactionService;

  function element<T extends HTMLElement>(selector: string): T {
    const result = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!result) throw new Error(`Element not found: ${selector}`);
    return result;
  }

  function cards(): NodeListOf<HTMLElement> {
    return (fixture.nativeElement as HTMLElement).querySelectorAll('app-transaction-card');
  }

  function changeSelect(selector: string, value: string): void {
    const select = element<HTMLSelectElement>(selector);
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Transactions],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Transactions);
    component = fixture.componentInstance;
    service = fixture.debugElement.injector.get(TransactionService);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('displays Turkish filter labels but filters using the original category keys', () => {
    const options = Array.from(element<HTMLSelectElement>('#transaction-category-filter').options);
    expect(options.find((o) => o.value === 'salary')?.textContent?.trim()).toBe('Maaş');
    expect(options.find((o) => o.value === 'groceries')?.textContent?.trim()).toBe('Market');
    changeSelect('#transaction-category-filter', 'groceries');
    expect(component.selectedCategory()).toBe('groceries');
    expect(component.filteredTransactions().map((t) => t.id)).toEqual([2, 8]);
    expect(cards()).toHaveLength(2);
  });
  it('UT-01: should initialize with all transactions and no active filters', () => {
    expect(component.transactions()).toEqual(service.getAll());
    expect(component.transactions()).toHaveLength(12);
    expect(component.selectedType()).toBe('all');
    expect(component.selectedCategory()).toBe('all');
    expect(component.filteredTransactions()).toEqual(component.transactions());
    expect(component.hasActiveFilters()).toBe(false);
  });

  it('UT-02: should expose all categories when the type is all', () => {
    expect(component.availableCategories()).toEqual([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]);
  });

  it('UT-03: should filter income and expose income categories', () => {
    component.onTypeChange('income');
    expect(component.selectedType()).toBe('income');
    expect(component.availableCategories()).toEqual(INCOME_CATEGORIES);
    expect(component.filteredTransactions()).toEqual(
      component.transactions().filter((t) => t.type === 'income'),
    );
    expect(component.filteredTransactions()).toHaveLength(4);
  });

  it('UT-04: should filter expenses and expose expense categories', () => {
    component.onTypeChange('expense');
    expect(component.selectedType()).toBe('expense');
    expect(component.availableCategories()).toEqual(EXPENSE_CATEGORIES);
    expect(component.filteredTransactions()).toEqual(
      component.transactions().filter((t) => t.type === 'expense'),
    );
    expect(component.filteredTransactions()).toHaveLength(8);
  });

  it('UT-05: should filter by category when all types are selected', () => {
    component.onCategoryChange('groceries');
    expect(component.selectedType()).toBe('all');
    expect(component.selectedCategory()).toBe('groceries');
    expect(component.filteredTransactions().map((t) => t.id)).toEqual([2, 8]);
  });

  it('UT-06: should combine type and category filters', () => {
    component.onTypeChange('income');
    component.onCategoryChange('salary');
    expect(component.filteredTransactions().map((t) => t.id)).toEqual([1, 7, 10]);
  });

  it('UT-07: should ignore an invalid type without changing the current filters', () => {
    component.onTypeChange('expense');
    component.onCategoryChange('rent');
    component.onTypeChange('invalid-type');
    expect(component.selectedType()).toBe('expense');
    expect(component.selectedCategory()).toBe('rent');
    expect(component.filteredTransactions().map((t) => t.id)).toEqual([5, 11]);
  });

  it('UT-08: should ignore an unknown category', () => {
    component.onCategoryChange('salary');
    component.onCategoryChange('invalid-category');
    expect(component.selectedCategory()).toBe('salary');
  });

  it('UT-09: should reject categories incompatible with the selected type', () => {
    component.onTypeChange('expense');
    component.onCategoryChange('groceries');
    component.onCategoryChange('salary');
    expect(component.selectedCategory()).toBe('groceries');
    component.onTypeChange('income');
    component.onCategoryChange('rent');
    expect(component.selectedCategory()).toBe('all');
  });

  it('UT-10: should reset an incompatible category when the type changes', () => {
    component.onTypeChange('income');
    component.onCategoryChange('salary');
    component.onTypeChange('expense');
    expect(component.selectedCategory()).toBe('all');
    expect(component.filteredTransactions()).toHaveLength(8);
  });

  it('UT-11: should preserve a compatible category when the type changes', () => {
    component.onCategoryChange('groceries');
    component.onTypeChange('expense');
    expect(component.selectedCategory()).toBe('groceries');
    component.onTypeChange('all');
    expect(component.selectedCategory()).toBe('groceries');
    expect(component.filteredTransactions().map((t) => t.id)).toEqual([2, 8]);
  });

  it('UT-12: should clear only the category when all categories are selected', () => {
    component.onTypeChange('income');
    component.onCategoryChange('salary');
    component.onCategoryChange('all');
    expect(component.selectedType()).toBe('income');
    expect(component.selectedCategory()).toBe('all');
    expect(component.filteredTransactions()).toHaveLength(4);
  });

  it('UT-13: should report active filters whenever either filter is selected', () => {
    expect(component.hasActiveFilters()).toBe(false);
    component.onCategoryChange('salary');
    expect(component.hasActiveFilters()).toBe(true);
    component.onCategoryChange('all');
    expect(component.hasActiveFilters()).toBe(false);
    component.onTypeChange('expense');
    expect(component.hasActiveFilters()).toBe(true);
  });

  it('UT-14: should reset both filters and restore the full list', () => {
    component.onTypeChange('expense');
    component.onCategoryChange('rent');
    component.resetFilters();
    expect(component.selectedType()).toBe('all');
    expect(component.selectedCategory()).toBe('all');
    expect(component.hasActiveFilters()).toBe(false);
    expect(component.filteredTransactions()).toEqual(service.getAll());
  });

  it('DOM-01: should render the transaction cards and result count', () => {
    expect(cards()).toHaveLength(12);
    expect(element('.transactions__result-count').textContent?.trim()).toBe('12 işlem bulundu.');
    expect(cards()[0].textContent).toContain(component.transactions()[0].description);
    expect((fixture.nativeElement as HTMLElement).querySelector('.transactions__empty')).toBeNull();
  });

  it('DOM-02: should update the category options and cards through dropdown events', () => {
    changeSelect('#transaction-type-filter', 'income');
    const categorySelect = element<HTMLSelectElement>('#transaction-category-filter');
    expect(Array.from(categorySelect.options).map((option) => option.value)).toEqual([
      'all',
      ...INCOME_CATEGORIES,
    ]);
    expect(cards()).toHaveLength(4);
    changeSelect('#transaction-category-filter', 'salary');
    expect(cards()).toHaveLength(3);
    expect(element('.transactions__result-count').textContent?.trim()).toBe('3 işlem bulundu.');
  });

  it('DOM-03: should show an empty state and restore the list from its reset button', () => {
    changeSelect('#transaction-type-filter', 'income');
    changeSelect('#transaction-category-filter', 'investment');
    expect(cards()).toHaveLength(0);
    expect(element('.transactions__empty-title').textContent?.trim()).toBe('İşlem bulunamadı');
    expect(element('.transactions__result-count').textContent?.trim()).toBe('0 işlem bulundu.');
    element<HTMLButtonElement>('.transactions__empty-button').click();
    fixture.detectChanges();
    expect(cards()).toHaveLength(12);
    expect((fixture.nativeElement as HTMLElement).querySelector('.transactions__empty')).toBeNull();
  });

  it('DOM-04: should show the filter reset button only when needed and reset both selects', () => {
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.transactions__reset-button')).toBeNull();
    changeSelect('#transaction-type-filter', 'expense');
    changeSelect('#transaction-category-filter', 'rent');
    element<HTMLButtonElement>('.transactions__reset-button').click();
    fixture.detectChanges();
    expect(element<HTMLSelectElement>('#transaction-type-filter').value).toBe('all');
    expect(element<HTMLSelectElement>('#transaction-category-filter').value).toBe('all');
    expect(cards()).toHaveLength(12);
    expect(root.querySelector('.transactions__reset-button')).toBeNull();
  });

  describe('Reactive service and computed filters', () => {
    const expense = {
      description: 'Reaktif market testi',
      amount: 420,
      type: 'expense',
      category: 'groceries',
      date: '2026-12-09',
    } as const;

    it('should reference the exact service signal instead of a one-time array copy', () => {
      expect(component.transactions).toBe(service.transactions);
      expect(component.transactions()).toBe(service.transactions());
    });

    it('should cache computed categories and filtered results until dependencies change', () => {
      const categories = component.availableCategories();
      const filtered = component.filteredTransactions();
      expect(component.availableCategories()).toBe(categories);
      expect(component.filteredTransactions()).toBe(filtered);
      component.onTypeChange('income');
      expect(component.availableCategories()).toEqual(INCOME_CATEGORIES);
      expect(component.filteredTransactions()).not.toBe(filtered);
      const incomeCategories = component.availableCategories();
      const incomeResults = component.filteredTransactions();
      component.onCategoryChange('salary');
      expect(component.availableCategories()).toBe(incomeCategories);
      expect(component.filteredTransactions()).not.toBe(incomeResults);
      expect(component.filteredTransactions()).toHaveLength(3);
    });

    it('should update the existing component and DOM when the service creates a transaction', () => {
      const created = service.addTransaction(expense);
      expect(component.transactions()).toHaveLength(13);
      expect(component.filteredTransactions()).toContainEqual(created);
      fixture.detectChanges();
      expect(cards()).toHaveLength(13);
      expect(element('.transactions__result-count').textContent?.trim()).toBe('13 işlem bulundu.');
      expect(cards()[12].textContent).toContain(expense.description);
    });

    it('should include an externally added record matching the active filters', () => {
      changeSelect('#transaction-type-filter', 'expense');
      changeSelect('#transaction-category-filter', 'groceries');
      const created = service.addTransaction(expense);
      fixture.detectChanges();
      expect(component.filteredTransactions().map((t) => t.id)).toEqual([2, 8, created.id]);
      expect(cards()).toHaveLength(3);
      expect(component.selectedType()).toBe('expense');
      expect(component.selectedCategory()).toBe('groceries');
    });

    it('should exclude a newly created record that does not match the active filters', () => {
      changeSelect('#transaction-type-filter', 'income');
      const created = service.addTransaction(expense);
      fixture.detectChanges();
      expect(component.transactions()).toContainEqual(created);
      expect(component.filteredTransactions().some((t) => t.id === created.id)).toBe(false);
      expect(cards()).toHaveLength(4);
      expect(element('.transactions__result-count').textContent?.trim()).toBe('4 işlem bulundu.');
    });

    it('should update an existing card after an external service update without recreating the page', () => {
      const originalCard = cards()[1];
      const updated = service.updateTransaction(2, expense);
      fixture.detectChanges();
      expect(component.filteredTransactions().find((t) => t.id === 2)).toEqual(updated);
      expect(cards()[1]).toBe(originalCard);
      expect(cards()[1].textContent).toContain(expense.description);
      expect(cards()).toHaveLength(12);
    });

    it('should move an updated record into and out of the filtered results', () => {
      changeSelect('#transaction-type-filter', 'expense');
      changeSelect('#transaction-category-filter', 'groceries');
      service.updateTransaction(3, expense);
      fixture.detectChanges();
      expect(component.filteredTransactions().map((t) => t.id)).toEqual([2, 3, 8]);
      expect(cards()).toHaveLength(3);
      service.updateTransaction(3, { ...expense, type: 'income', category: 'salary' });
      fixture.detectChanges();
      expect(component.filteredTransactions().map((t) => t.id)).toEqual([2, 8]);
      expect(cards()).toHaveLength(2);
    });

    it('should react to external deletion of the last matching record and show the empty state', () => {
      changeSelect('#transaction-type-filter', 'expense');
      changeSelect('#transaction-category-filter', 'groceries');
      service.deleteTransaction(2);
      service.deleteTransaction(8);
      fixture.detectChanges();
      expect(component.filteredTransactions()).toEqual([]);
      expect(component.transactions()).toHaveLength(10);
      expect(cards()).toHaveLength(0);
      expect(element('.transactions__empty-title').textContent?.trim()).toBe('İşlem bulunamadı');
      expect(element('.transactions__result-count').textContent?.trim()).toBe('0 işlem bulundu.');
      expect(component.hasActiveFilters()).toBe(true);
    });

    it('should share service updates between two mounted Transactions components with independent filters', () => {
      const second = TestBed.createComponent(Transactions);
      try {
        second.detectChanges();
        component.onTypeChange('income');
        second.componentInstance.onTypeChange('expense');
        const created = service.addTransaction(expense);
        fixture.detectChanges();
        second.detectChanges();
        expect(second.componentInstance.transactions).toBe(component.transactions);
        expect(component.filteredTransactions()).toHaveLength(4);
        expect(second.componentInstance.filteredTransactions()).toHaveLength(9);
        expect(second.componentInstance.filteredTransactions()).toContainEqual(created);
        expect(cards()).toHaveLength(4);
        expect(
          (second.nativeElement as HTMLElement).querySelectorAll('app-transaction-card'),
        ).toHaveLength(9);
      } finally {
        second.destroy();
      }
    });
  });
});

describe('Transactions - Edit navigation', () => {
  let fixture: ComponentFixture<Transactions>;
  let component: Transactions;
  let service: TransactionService;
  let router: Router;

  function editButtons(): HTMLButtonElement[] {
    return Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
        '.transaction-card__edit-button',
      ),
    );
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Transactions],
      providers: [provideRouter([])],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(Transactions);
    component = fixture.componentInstance;
    service = fixture.debugElement.injector.get(TransactionService);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => vi.restoreAllMocks());

  it('should not navigate when the list first renders', () => {
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should navigate to the requested transaction edit route', async () => {
    await component.onEditTransaction(5);
    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/transactions/edit', 5]);
  });

  it('should await the navigation promise before completing the handler', async () => {
    let finish!: (value: boolean) => void;
    const pendingNavigation = new Promise<boolean>((resolve) => {
      finish = resolve;
    });
    vi.mocked(router.navigate).mockReturnValueOnce(pendingNavigation);
    let completed = false;
    const handler = component.onEditTransaction(1).then(() => {
      completed = true;
    });
    try {
      await Promise.resolve();
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/transactions/edit', 1]);
      expect(completed).toBe(false);
    } finally {
      finish(true);
      await handler;
    }
    expect(completed).toBe(true);
  });

  it('should forward each rendered card ID through its output to the parent router', async () => {
    const buttons = editButtons();
    const ids = component.filteredTransactions().map((transaction) => transaction.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(buttons).toHaveLength(ids.length);
    for (const button of buttons) {
      button.click();
      await fixture.whenStable();
    }
    expect(vi.mocked(router.navigate).mock.calls.map(([commands]) => commands)).toEqual(
      ids.map((id) => ['/transactions/edit', id]),
    );
  });

  it('should navigate using the real ID after type and category filtering', async () => {
    component.onTypeChange('expense');
    component.onCategoryChange('groceries');
    fixture.detectChanges();
    const filtered = component.filteredTransactions();
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((t) => t.type === 'expense' && t.category === 'groceries')).toBe(true);
    const buttons = editButtons();
    expect(buttons).toHaveLength(filtered.length);
    buttons[0].click();
    await fixture.whenStable();
    expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/transactions/edit', filtered[0].id]);
  });

  it('should warn when navigation resolves to false', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(router.navigate).mockResolvedValueOnce(false);
    await component.onEditTransaction(3);
    expect(warn).toHaveBeenCalledExactlyOnceWith('Düzenleme sayfasına yönlendirme tamamlanamadı.');
  });

  it('should catch and log rejected navigation promises', async () => {
    const error = new Error('Test Router hatası');
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(router.navigate).mockRejectedValueOnce(error);
    await expect(component.onEditTransaction(2)).resolves.toBeUndefined();
    expect(logError).toHaveBeenCalledExactlyOnceWith(
      'Düzenleme sayfasına yönlendirme sırasında hata oluştu.',
      error,
    );
  });

  it('should not create, update or delete transactions when requesting an edit', async () => {
    const before = service.getAll();
    const add = vi.spyOn(service, 'addTransaction');
    const update = vi.spyOn(service, 'updateTransaction');
    const remove = vi.spyOn(service, 'deleteTransaction');
    await component.onEditTransaction(before[0].id);
    expect(add).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect(service.getAll()).toEqual(before);
  });
});

// Delete integration: real TransactionService and ToastService, native dialog mock.
// Focus, backdrop and keyboard trapping require a real browser manual test.
describe('Transactions - Delete confirmation and integration', () => {
  let fixture: ComponentFixture<Transactions>;
  let component: Transactions;
  let service: TransactionService;
  let toast: ToastService;
  let router: Router;
  let dialog: HTMLDialogElement;

  function element<T extends HTMLElement>(selector: string): T {
    const result = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!result) throw new Error(`Element not found: ${selector}`);
    return result;
  }

  function cards(): NodeListOf<HTMLElement> {
    return (fixture.nativeElement as HTMLElement).querySelectorAll('app-transaction-card');
  }

  function requestDelete(id: number): void {
    const index = component.filteredTransactions().findIndex((t) => t.id === id);
    if (index < 0) throw new Error(`Visible transaction not found: ${id}`);
    const button = cards()[index].querySelector<HTMLButtonElement>(
      '.transaction-card__delete-button',
    );
    if (!button) throw new Error('Delete button not found');
    button.click();
    fixture.detectChanges();
  }

  function confirm(): void {
    element<HTMLButtonElement>('.modal__confirm-button').click();
    fixture.detectChanges();
  }

  function cancel(): void {
    element<HTMLButtonElement>('.modal__cancel-button').click();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Transactions],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Transactions);
    component = fixture.componentInstance;
    service = fixture.debugElement.injector.get(TransactionService);
    toast = TestBed.inject(ToastService);
    router = TestBed.inject(Router);
    fixture.detectChanges();
    await fixture.whenStable();
    dialog = element<HTMLDialogElement>('dialog.modal');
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

  it('should render one closed warning dialog shared by all cards', () => {
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('app-modal')).toHaveLength(1);
    expect(dialog.open).toBe(false);
    expect(dialog.getAttribute('data-type')).toBe('warning');
    expect(element('.modal__title').textContent?.trim()).toBe('İşlemi Sil');
    expect(element('.modal__confirm-button').textContent?.trim()).toBe('Sil');
    expect(element('.modal__cancel-button').textContent?.trim()).toBe('Vazgeç');
  });

  it('should open the modal on card delete without changing data or navigating', () => {
    const before = service.getAll();
    const remove = vi.spyOn(service, 'deleteTransaction');
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    requestDelete(2);
    expect(dialog.open).toBe(true);
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    expect(remove).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
    expect(service.getAll()).toEqual(before);
    expect(component.transactions()).toEqual(before);
    expect(toast.notification()).toBeNull();
  });

  it('should cancel without deleting and allow a different request', () => {
    const before = service.getAll();
    const remove = vi.spyOn(service, 'deleteTransaction');
    requestDelete(2);
    cancel();
    expect(dialog.open).toBe(false);
    expect(remove).not.toHaveBeenCalled();
    expect(service.getAll()).toEqual(before);
    expect(toast.notification()).toBeNull();
    requestDelete(3);
    confirm();
    expect(remove).toHaveBeenCalledExactlyOnceWith(3);
    expect(service.getById(2)).toBeDefined();
  });

  it('should handle native cancel (Escape path) without deleting and reset the selection', () => {
    const remove = vi.spyOn(service, 'deleteTransaction');
    requestDelete(2);
    const event = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(event);
    fixture.detectChanges();
    expect(event.defaultPrevented).toBe(true);
    expect(dialog.open).toBe(false);
    expect(remove).not.toHaveBeenCalled();
    expect(toast.notification()).toBeNull();
    requestDelete(1);
    confirm();
    expect(remove).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('should delete only the requested record and refresh the DOM and result count', () => {
    const before = service.getAll();
    const remove = vi.spyOn(service, 'deleteTransaction');
    requestDelete(2);
    confirm();
    expect(dialog.open).toBe(false);
    expect(remove).toHaveBeenCalledExactlyOnceWith(2);
    expect(service.getAll()).toEqual(before.filter((t) => t.id !== 2));
    expect(component.transactions()).toEqual(service.getAll());
    expect(cards()).toHaveLength(11);
    expect(element('.transactions__result-count').textContent?.trim()).toBe('11 işlem bulundu.');
    expect(
      Array.from(cards()).some((card) =>
        card.textContent?.includes(before.find((t) => t.id === 2)!.description),
      ),
    ).toBe(false);
  });

  it('should show a success toast only after confirming a successful deletion', () => {
    const success = vi.spyOn(toast, 'success');
    requestDelete(2);
    expect(success).not.toHaveBeenCalled();
    confirm();
    expect(success).toHaveBeenCalledExactlyOnceWith('İşlem başarıyla silindi.');
    expect(toast.notification()).toMatchObject({
      type: 'success',
      message: 'İşlem başarıyla silindi.',
    });
  });

  it('should preserve type and category filters and delete the actual filtered card ID', () => {
    component.onTypeChange('expense');
    component.onCategoryChange('groceries');
    fixture.detectChanges();
    const remove = vi.spyOn(service, 'deleteTransaction');
    requestDelete(8);
    confirm();
    expect(remove).toHaveBeenCalledExactlyOnceWith(8);
    expect(component.selectedType()).toBe('expense');
    expect(component.selectedCategory()).toBe('groceries');
    expect(component.filteredTransactions().map((t) => t.id)).toEqual([2]);
    expect(cards()).toHaveLength(1);
    expect(element<HTMLSelectElement>('#transaction-type-filter').value).toBe('expense');
    expect(element<HTMLSelectElement>('#transaction-category-filter').value).toBe('groceries');
  });

  it('should show the filtered empty state when the final matching record is removed', () => {
    component.onTypeChange('expense');
    component.onCategoryChange('groceries');
    fixture.detectChanges();
    requestDelete(2);
    confirm();
    requestDelete(8);
    confirm();
    expect(component.filteredTransactions()).toHaveLength(0);
    expect(service.getAll()).toHaveLength(10);
    expect(cards()).toHaveLength(0);
    expect(element('.transactions__empty-title').textContent?.trim()).toBe('İşlem bulunamadı');
    expect(element('.transactions__result-count').textContent?.trim()).toBe('0 işlem bulundu.');
    element<HTMLButtonElement>('.transactions__empty-button').click();
    fixture.detectChanges();
    expect(cards()).toHaveLength(10);
  });

  it('should show the empty state when the entire transaction list is deleted', () => {
    const ids = component.transactions().map((t) => t.id);
    for (const id of ids) {
      requestDelete(id);
      confirm();
    }
    expect(service.getAll()).toEqual([]);
    expect(component.transactions()).toEqual([]);
    expect(cards()).toHaveLength(0);
    expect(element('.transactions__result-count').textContent?.trim()).toBe('0 işlem bulundu.');
    expect(element('.transactions__empty-title').textContent?.trim()).toBe('İşlem bulunamadı');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-modal')).not.toBeNull();
  });

  it('should ignore a second delete request while a confirmation is pending', () => {
    const remove = vi.spyOn(service, 'deleteTransaction');
    requestDelete(2);
    component.onDeleteTransaction(3);
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    confirm();
    expect(remove).toHaveBeenCalledExactlyOnceWith(2);
    expect(service.getById(3)).toBeDefined();
  });

  it('should ignore confirmation without a pending transaction', () => {
    const remove = vi.spyOn(service, 'deleteTransaction');
    component.onConfirmDelete();
    expect(remove).not.toHaveBeenCalled();
    expect(service.getAll()).toHaveLength(12);
    expect(toast.notification()).toBeNull();
  });

  it('should not delete twice when confirmation is repeated', () => {
    const remove = vi.spyOn(service, 'deleteTransaction');
    requestDelete(2);
    confirm();
    component.onConfirmDelete();
    expect(remove).toHaveBeenCalledExactlyOnceWith(2);
    expect(service.getAll()).toHaveLength(11);
  });

  it('should react to external deletion before confirmation and show an error when the record is already missing', () => {
    requestDelete(2);
    service.deleteTransaction(2);
    fixture.detectChanges();
    expect(cards()).toHaveLength(11);
    expect(component.transactions().some((t) => t.id === 2)).toBe(false);
    const success = vi.spyOn(toast, 'success');
    confirm();
    expect(component.transactions()).toEqual(service.getAll());
    expect(cards()).toHaveLength(11);
    expect(success).not.toHaveBeenCalled();
    expect(toast.notification()).toMatchObject({
      type: 'error',
      title: 'İşlem silinemedi!',
      message: 'Silinecek işlem bulunamadı.',
    });
    expect(dialog.open).toBe(false);
  });

  it('should report unexpected service errors without changing the list', () => {
    const before = service.getAll();
    const failure = new Error('Test service failure');
    const remove = vi.spyOn(service, 'deleteTransaction').mockImplementationOnce(() => {
      throw failure;
    });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const success = vi.spyOn(toast, 'success');
    requestDelete(2);
    confirm();
    expect(remove).toHaveBeenCalledExactlyOnceWith(2);
    expect(service.getAll()).toEqual(before);
    expect(component.transactions()).toEqual(before);
    expect(cards()).toHaveLength(12);
    expect(success).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledExactlyOnceWith('İşlem silinirken hata oluştu.', failure);
    expect(toast.notification()).toMatchObject({
      type: 'error',
      title: 'İşlem silinemedi!',
      message: 'Silme işlemi sırasında beklenmeyen bir hata oluştu.',
    });
    expect(dialog.open).toBe(false);
  });

  it('should permit a new successful deletion after a failed request', () => {
    const remove = vi.spyOn(service, 'deleteTransaction').mockReturnValueOnce(false);
    requestDelete(2);
    confirm();
    expect(toast.notification()?.type).toBe('error');
    requestDelete(3);
    confirm();
    expect(remove.mock.calls).toEqual([[2], [3]]);
    expect(service.getById(2)).toBeDefined();
    expect(service.getById(3)).toBeUndefined();
    expect(toast.notification()?.type).toBe('success');
  });

  it('should not create, update or navigate while deleting a record', () => {
    const add = vi.spyOn(service, 'addTransaction');
    const update = vi.spyOn(service, 'updateTransaction');
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    requestDelete(2);
    confirm();
    expect(add).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('should update cards after confirmed deletion without manually calling getAll', () => {
    const readAll = vi.spyOn(service, 'getAll');
    const before = component.transactions();
    requestDelete(2);
    confirm();
    expect(readAll).not.toHaveBeenCalled();
    expect(component.transactions()).not.toBe(before);
    expect(component.transactions()).toEqual(before.filter((t) => t.id !== 2));
    expect(cards()).toHaveLength(11);
    expect(element('.transactions__result-count').textContent?.trim()).toBe('11 işlem bulundu.');
  });
});
