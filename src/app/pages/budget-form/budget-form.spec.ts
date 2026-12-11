import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BudgetForm } from './budget-form';
import { BudgetService } from '../../services/budget-service';
import { ToastService } from '../../services/toast-service';
import { EXPENSE_CATEGORIES } from '../../models/transaction.model';
import { getCurrentMonth } from '../../utils/date.utils';
import type { BudgetInput } from '../../models/budget.model';
import { STORAGE_KEYS } from '../../constants/storage-keys';

// Test isolation: her test temiz storage ile başlar ve mock verileri yükler.
beforeEach(() => {
  localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
  localStorage.removeItem(STORAGE_KEYS.BUDGETS);
  localStorage.removeItem(STORAGE_KEYS.GOALS);
});


describe('BudgetForm', () => {
  let fixture: ComponentFixture<BudgetForm>;
  let component: BudgetForm;
  let service: BudgetService;
  let toast: ToastService;
  let router: Router;
  const validInput: BudgetInput = { category: 'education', month: '2026-12', limit: 2000 };

  async function setup(id: string | null = null): Promise<void> {
    await TestBed.configureTestingModule({ imports: [BudgetForm], providers: [provideRouter([]), {
      provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } },
    }] }).compileComponents();
    fixture = TestBed.createComponent(BudgetForm);
    component = fixture.componentInstance;
    service = fixture.debugElement.injector.get(BudgetService);
    toast = fixture.debugElement.injector.get(ToastService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await render();
  }
  async function render(): Promise<void> {
    fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
  }
  function element<T extends HTMLElement>(selector: string): T {
    const result = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!result) throw new Error(`Element bulunamadı: ${selector}`);
    return result;
  }
  async function submit(): Promise<void> {
    element<HTMLFormElement>('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await render();
  }
  function fill(data: BudgetInput = validInput): void { component.budgetForm.setValue(data); }
  afterEach(() => { toast?.dismiss(); vi.restoreAllMocks(); });

  describe('Initialization and route handling', () => {
    it('should create', async () => { await setup(); expect(component).toBeTruthy(); });
    it('should initialize add mode with empty controls and local current month', async () => {
      await setup();
      expect(component.isEditMode).toBe(false);
      expect(component.budgetId).toBeNull();
      expect(component.parsedBudgetId).toBeNull();
      expect(component.existingBudget).toBeUndefined();
      expect(component.loadError()).toBeNull();
      expect(component.submitError()).toBeNull();
      expect(component.budgetForm.getRawValue()).toEqual({ category: '', month: getCurrentMonth(), limit: null });
    });
    it('should display the add mode title and submit label', async () => {
      await setup();
      expect(element('h1').textContent).toContain('Bütçe Ekle');
      expect(element('button[type="submit"]').textContent).toContain('Bütçeyi Kaydet');
    });
    it('should expose only the expense category options', async () => {
      await setup();
      expect(component.availableCategories).toEqual(EXPENSE_CATEGORIES);
      expect(Array.from(element<HTMLSelectElement>('#category').options).map(o => o.value)).toEqual(['', ...EXPENSE_CATEGORIES]);
    });
    it('displays Turkish category labels while preserving expense option values', async () => {
      await setup();
      const options = Array.from(element<HTMLSelectElement>('#category').options);
      expect(options.find(o => o.value === 'groceries')?.textContent?.trim()).toBe('Market');
      expect(options.find(o => o.value === 'rent')?.textContent?.trim()).toBe('Kira');
      expect(options.map(o => o.value)).toEqual(['', ...EXPENSE_CATEGORIES]);
    });
    it('should populate all form fields for a valid edit ID', async () => {
      await setup('2');
      expect(component.isEditMode).toBe(true);
      expect(component.parsedBudgetId).toBe(2);
      expect(component.existingBudget).toEqual(service.getById(2));
      expect(component.budgetForm.getRawValue()).toEqual({ category: 'rent', month: '2026-12', limit: 14000 });
      expect(component.loadError()).toBeNull();
      expect(component.budgetForm.valid).toBe(true);
      expect(element<HTMLInputElement>('#limit').value).toBe('14000');
    });
    it('should display edit mode headings and submit label', async () => {
      await setup('2');
      expect(element('h1').textContent).toContain('Bütçe Düzenle');
      expect(element('button[type="submit"]').textContent).toContain('Değişiklikleri Kaydet');
    });
    it.each(['abc', '-5', '0', '1.5', '01', '9007199254740992'])('should detect invalid edit ID %s without entering add mode', async id => {
      await setup(id);
      expect(component.isEditMode).toBe(true);
      expect(component.parsedBudgetId).toBeNull();
      expect(component.loadError()).toBe('invalid-id');
      expect(element('.error-state').textContent).toContain('Geçersiz bütçe ID değeri');
      expect((fixture.nativeElement as HTMLElement).querySelector('form')).toBeNull();
    });
    it('should detect a missing budget', async () => {
      await setup('99999');
      expect(component.loadError()).toBe('not-found');
      expect(element('.error-state').textContent).toContain('Bütçe bulunamadı');
    });
    it('should block saving when there is a load error', async () => {
      await setup('abc');
      const add = vi.spyOn(service, 'addBudget'); const update = vi.spyOn(service, 'updateBudget');
      fill(); component.onSubmit();
      expect(add).not.toHaveBeenCalled(); expect(update).not.toHaveBeenCalled(); expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should navigate back from the error state', async () => {
      await setup('99999');
      element<HTMLButtonElement>('.error-state button').click();
      expect(router.navigate).toHaveBeenCalledWith(['/budgets']);
    });
    it('should keep category and month non-nullable on reset', async () => {
      await setup(); fill(); component.budgetForm.reset();
      expect(component.budgetForm.getRawValue()).toEqual({ category: '', month: getCurrentMonth(), limit: null });
    });
  });

  describe('Validation', () => {
    it('should reject an empty required category', async () => {
      await setup(); expect(component.budgetForm.controls.category.hasError('required')).toBe(true);
    });
    it('should reject an empty month', async () => {
      await setup(); component.budgetForm.controls.month.setValue(''); expect(component.budgetForm.controls.month.hasError('required')).toBe(true);
    });
    it.each(['2026-00', '2026-13', '26-12', '2026-2', '2026-12-01', 'abc'])('should reject invalid month %s', async month => {
      await setup(); component.budgetForm.controls.month.setValue(month); expect(component.budgetForm.controls.month.hasError('pattern')).toBe(true);
    });
    it.each(['2026-01', '2026-12', '2027-02'])('should accept valid month %s', async month => {
      await setup(); component.budgetForm.controls.month.setValue(month); expect(component.budgetForm.controls.month.valid).toBe(true);
    });
    it.each([null, 0, -1, NaN, Infinity, -Infinity])('should reject invalid limit %s', async limit => {
      await setup(); component.budgetForm.controls.limit.setValue(limit); expect(component.budgetForm.controls.limit.invalid).toBe(true);
    });
    it.each([0.01, 100, 2500.75])('should accept positive finite limit %s', async limit => {
      await setup(); component.budgetForm.controls.limit.setValue(limit); expect(component.budgetForm.controls.limit.valid).toBe(true);
    });
    it('should not show an untouched pristine invalid control', async () => {
      await setup(); expect(component.shouldShowError(component.budgetForm.controls.category)).toBe(false);
      expect((fixture.nativeElement as HTMLElement).querySelector('#category-error')).toBeNull();
    });
    it('should show a touched invalid control', async () => {
      await setup(); const control = component.budgetForm.controls.category;
      control.markAsTouched(); await render();
      expect(component.shouldShowError(control)).toBe(true);
      expect(element('#category-error').textContent).toContain('Lütfen bir gider kategorisi seçiniz.');
    });
    it('should show a dirty invalid control', async () => {
      await setup(); const control = new FormControl('', Validators.required); control.markAsDirty(); expect(component.shouldShowError(control)).toBe(true);
    });
    it('should not show an error for a valid touched and dirty control', async () => {
      await setup(); const control = new FormControl('valid', Validators.required); control.markAsTouched(); control.markAsDirty(); expect(component.shouldShowError(control)).toBe(false);
    });
    it('should mark invalid fields touched and warn without saving', async () => {
      await setup(); const add = vi.spyOn(service, 'addBudget');
      await submit();
      expect(component.budgetForm.controls.category.touched).toBe(true);
      expect(component.budgetForm.controls.limit.touched).toBe(true);
      expect(element('#limit-error').textContent).toContain('Bütçe limiti boş bırakılamaz.');
      expect(toast.notification()?.type).toBe('warning');
      expect(add).not.toHaveBeenCalled(); expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should display the limit validation error for a negative value', async () => {
      await setup(); fill(); component.budgetForm.controls.limit.setValue(-100); await submit();
      expect(element('#limit-error').textContent).toContain('sıfırdan büyük');
    });
    it('should clear the previous submit error before validation', async () => {
      await setup(); component.submitError.set('Eski hata'); await submit(); expect(component.submitError()).toBeNull();
    });
  });

  describe('Create and update integration', () => {
    it('should create a budget from the actual form submit and navigate to budgets', async () => {
      await setup(); const before = service.getAll().length; fill(); await submit();
      expect(service.getAll()).toHaveLength(before + 1);
      expect(service.getAll()).toContainEqual(expect.objectContaining(validInput));
      expect(toast.notification()).toMatchObject({ type: 'success', message: 'Bütçe başarıyla oluşturuldu.' });
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/budgets']);
      expect(component.submitError()).toBeNull();
    });
    it('should update rather than create and navigate to budgets after edit submit', async () => {
      await setup('2'); const before = service.getAll().length; const add = vi.spyOn(service, 'addBudget');
      component.budgetForm.controls.limit.setValue(15000); await submit();
      expect(service.getById(2)).toEqual({ id: 2, category: 'rent', month: '2026-12', limit: 15000 });
      expect(service.getAll()).toHaveLength(before); expect(add).not.toHaveBeenCalled();
      expect(toast.notification()).toMatchObject({ type: 'success', message: 'Bütçe başarıyla güncellendi.' });
      expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/budgets']);
    });
    it('should read DOM controls and save the selected values', async () => {
      await setup();
      const category = element<HTMLSelectElement>('#category'); category.value = 'education'; category.dispatchEvent(new Event('change', { bubbles: true }));
      const month = element<HTMLInputElement>('#month'); month.value = '2027-01'; month.dispatchEvent(new Event('input', { bubbles: true }));
      const limit = element<HTMLInputElement>('#limit'); limit.value = '1500.50'; limit.dispatchEvent(new Event('input', { bubbles: true }));
      await submit();
      expect(service.getAll()).toContainEqual(expect.objectContaining({ category: 'education', month: '2027-01', limit: 1500.5 }));
    });
    it('should reject a duplicate category and month on create', async () => {
      await setup(); const before = service.getAll(); fill({ category: 'rent', month: '2026-12', limit: 2000 }); await submit();
      expect(service.getAll()).toEqual(before);
      expect(component.submitError()).toBe('Bu kategori için seçilen ayda zaten bir bütçe bulunmaktadır.');
      expect(element('.submit-error').textContent).toContain('zaten bir bütçe');
      expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should reject updating a budget into another budget\'s category and month', async () => {
      await setup('2'); const before = service.getById(2); fill({ category: 'groceries', month: '2026-12', limit: 2000 }); await submit();
      expect(service.getById(2)).toEqual(before); expect(component.submitError()).toContain('zaten bir bütçe'); expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should allow updating the same category and month of its own budget', async () => {
      await setup('2'); await submit(); expect(component.submitError()).toBeNull(); expect(router.navigate).toHaveBeenCalledWith(['/budgets']);
    });
    it('should allow the same category in a different month', async () => {
      await setup(); fill({ category: 'rent', month: '2027-01', limit: 2000 }); await submit();
      expect(service.getAll()).toContainEqual(expect.objectContaining({ category: 'rent', month: '2027-01', limit: 2000 }));
      expect(router.navigate).toHaveBeenCalledWith(['/budgets']);
    });
    it('should detect a budget deleted after the form was loaded', async () => {
      await setup('2'); service.deleteBudget(2); await submit();
      expect(component.submitError()).toBe('Güncellenecek bütçe bulunamadı.'); expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should reject an invalid runtime category even if required passes', async () => {
      await setup(); fill();
      component.budgetForm.controls.category.setValue('salary' as BudgetInput['category']);
      const add = vi.spyOn(service, 'addBudget'); await submit();
      expect(add).not.toHaveBeenCalled(); expect(component.submitError()).toBe('Geçersiz gider kategorisi.'); expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should handle a service Error and preserve form values', async () => {
      await setup(); fill(); vi.spyOn(service, 'addBudget').mockImplementation(() => { throw new Error('Kayıt hatası'); }); await submit();
      expect(component.submitError()).toBe('Kayıt hatası'); expect(component.budgetForm.getRawValue()).toEqual(validInput); expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should handle an unknown thrown value', async () => {
      await setup(); fill(); vi.spyOn(service, 'addBudget').mockImplementation(() => { throw 'unexpected'; }); await submit();
      expect(component.submitError()).toBe('Bütçe kaydedilirken beklenmeyen bir hata oluştu.'); expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should allow a retry after a duplicate error', async () => {
      await setup(); fill({ category: 'rent', month: '2026-12', limit: 1000 }); await submit();
      expect(component.submitError()).not.toBeNull(); fill(); await submit();
      expect(component.submitError()).toBeNull(); expect(router.navigate).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/budgets']);
    });
    it('should cancel add without saving', async () => {
      await setup(); fill(); const before = service.getAll(); element<HTMLButtonElement>('.form-card__footer .btn--secondary').click();
      expect(service.getAll()).toEqual(before); expect(router.navigate).toHaveBeenCalledWith(['/budgets']);
    });
    it('should cancel edit without applying changes', async () => {
      await setup('2'); const before = service.getById(2); component.budgetForm.controls.limit.setValue(15000); component.onCancel();
      expect(service.getById(2)).toEqual(before); expect(router.navigate).toHaveBeenCalledWith(['/budgets']);
    });
  });
});
