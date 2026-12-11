import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GoalForm } from './goal-form';
import { GoalService } from '../../services/goal-service';
import { ToastService } from '../../services/toast-service';
import type { GoalInput } from '../../models/goal.model';
import { STORAGE_KEYS } from '../../constants/storage-keys';

// Test isolation: her test temiz storage ile başlar ve mock verileri yükler.
beforeEach(() => {
  localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
  localStorage.removeItem(STORAGE_KEYS.BUDGETS);
  localStorage.removeItem(STORAGE_KEYS.GOALS);
});


describe('GoalForm', () => {
  let fixture: ComponentFixture<GoalForm>;
  let component: GoalForm;
  let service: GoalService;
  let toast: ToastService;
  let router: Router;
  const validInput: GoalInput = { name: 'Yeni hedef', targetAmount: 40000 };

  async function setup(id: string | null = null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [GoalForm],
      providers: [provideRouter([]), {
        provide: ActivatedRoute,
        useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } },
      }],
    }).compileComponents();
    fixture = TestBed.createComponent(GoalForm);
    component = fixture.componentInstance;
    service = TestBed.inject(GoalService);
    toast = TestBed.inject(ToastService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await render();
  }
  async function render(): Promise<void> {
    fixture.detectChanges(); await fixture.whenStable(); fixture.detectChanges();
  }
  function element<T extends HTMLElement = HTMLElement>(selector: string): T {
    const result = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!result) throw new Error(`Element bulunamadı: ${selector}`);
    return result;
  }
  function fill(data: GoalInput = validInput): void { component.goalForm.setValue(data); }
  async function submit(): Promise<void> {
    element('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await render();
  }
  function typeInto(selector: string, value: string): void {
    const input = element<HTMLInputElement>(selector);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  afterEach(() => { toast?.dismiss(); vi.restoreAllMocks(); });

  describe('Initialization and route handling', () => {
    it('should create', async () => { await setup(); expect(component).toBeTruthy(); });
    it('should initialize an empty add form with no load error', async () => {
      await setup();
      expect(component.goalId).toBeNull();
      expect(component.parsedGoalId).toBeNull();
      expect(component.isEditMode).toBe(false);
      expect(component.existingGoal).toBeUndefined();
      expect(component.loadError()).toBeNull();
      expect(component.submitError()).toBeNull();
      expect(component.goalForm.getRawValue()).toEqual({ name: '', targetAmount: null });
    });
    it('should render add mode headings, button and savings information', async () => {
      await setup();
      expect(element('h1').textContent).toContain('Yeni Finansal Hedef');
      expect(element('.page__description').textContent).toContain('Birikim yapmak istediğin hedefi oluştur.');
      expect(element('.goal-form__title').textContent).toContain('Hedef Bilgileri');
      expect(element('button[type="submit"]').textContent).toContain('Hedef Oluştur');
      expect(element('.goal-form__info').textContent).toContain('0 TL');
    });
    it.each(['1', '2', '3'])('should populate edit mode for goal %s', async id => {
      await setup(id);
      const goal = service.getById(Number(id))!;
      expect(component.isEditMode).toBe(true);
      expect(component.parsedGoalId).toBe(Number(id));
      expect(component.existingGoal).toEqual(goal);
      expect(component.loadError()).toBeNull();
      expect(component.goalForm.getRawValue()).toEqual({ name: goal.name, targetAmount: goal.targetAmount });
      expect(component.goalForm.valid).toBe(true);
      expect(element<HTMLInputElement>('#goal-name').value).toBe(goal.name);
      expect(element<HTMLInputElement>('#goal-amount').value).toBe(String(goal.targetAmount));
    });
    it('should render edit mode labels and preservation information', async () => {
      await setup('1');
      expect(element('h1').textContent).toContain('Finansal Hedefi Düzenle');
      expect(element('.page__description').textContent).toContain('Mevcut hedef bilgilerini güncelle.');
      expect(element('.goal-form__title').textContent).toContain('Hedef Bilgilerini Düzenle');
      expect(element('button[type="submit"]').textContent).toContain('Değişiklikleri Kaydet');
      expect(element('.goal-form__info').textContent).toContain('Mevcut birikim miktarın korunacaktır.');
    });
    it.each(['abc', '-5', '0', '1.5', '01', '9007199254740992', ''])('should reject invalid edit ID %j', async id => {
      await setup(id);
      expect(component.isEditMode).toBe(true);
      expect(component.parsedGoalId).toBeNull();
      expect(component.existingGoal).toBeUndefined();
      expect(component.loadError()).toBe('invalid-id');
      expect(element('.goal-form__load-error').textContent).toContain('Geçersiz bir hedef ID');
      expect(fixture.nativeElement.querySelector('form')).toBeNull();
    });
    it('should detect valid but missing goal ID', async () => {
      await setup('999');
      expect(component.parsedGoalId).toBe(999);
      expect(component.loadError()).toBe('not-found');
      expect(element('.goal-form__load-error').textContent).toContain('Aradığınız finansal hedef bulunamadı.');
      expect(fixture.nativeElement.querySelector('form')).toBeNull();
    });
    it.each(['abc', '999'])('should block all writes with load error %s', async id => {
      await setup(id);
      const add = vi.spyOn(service, 'addGoal');
      const update = vi.spyOn(service, 'updateGoal');
      fill(); component.onSubmit();
      expect(add).not.toHaveBeenCalled();
      expect(update).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should navigate back from a load error', async () => {
      await setup('999'); element<HTMLButtonElement>('.goal-form__load-error button').click();
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/goals']);
    });
  });

  describe('Reactive forms and accessibility', () => {
    it('should only expose editable fields', async () => {
      await setup(); expect(Object.keys(component.goalForm.controls)).toEqual(['name', 'targetAmount']);
    });
    it('should start invalid and pristine with hidden validation messages', async () => {
      await setup();
      expect(component.goalForm.invalid).toBe(true);
      expect(component.goalForm.pristine).toBe(true);
      expect(fixture.nativeElement.querySelector('.goal-form__error')).toBeNull();
    });
    it.each(['', ' ', '\t\n'])('should reject blank name %j', async name => {
      await setup(); fill({ ...validInput, name });
      expect(component.goalForm.controls.name.invalid).toBe(true);
    });
    it.each([null, 0, -1, NaN, Infinity, -Infinity])('should reject invalid amount %s', async amount => {
      await setup(); fill(); component.goalForm.controls.targetAmount.setValue(amount);
      expect(component.goalForm.controls.targetAmount.invalid).toBe(true);
    });
    it.each([0.01, 1, 1000.5])('should accept valid amount %s', async amount => {
      await setup(); fill({ ...validInput, targetAmount: amount });
      expect(component.goalForm.valid).toBe(true);
    });
    it('should show errors only for invalid touched or dirty controls', async () => {
      await setup();
      const control = new FormControl('', Validators.required);
      expect(component.shouldShowError(control)).toBe(false);
      control.markAsTouched(); expect(component.shouldShowError(control)).toBe(true);
      control.markAsUntouched(); control.markAsDirty(); expect(component.shouldShowError(control)).toBe(true);
      control.setValue('Valid'); expect(component.shouldShowError(control)).toBe(false);
    });
    it('should map native input events to typed controls', async () => {
      await setup(); typeInto('#goal-name', 'Kamera'); typeInto('#goal-amount', '1234.5');
      expect(component.goalForm.getRawValue()).toEqual({ name: 'Kamera', targetAmount: 1234.5 });
    });
    it('should associate labels with the two inputs', async () => {
      await setup();
      expect(element<HTMLLabelElement>('label[for="goal-name"]').htmlFor).toBe(element('#goal-name').id);
      expect(element<HTMLLabelElement>('label[for="goal-amount"]').htmlFor).toBe(element('#goal-amount').id);
    });
    it('should expose required messages and aria attributes on invalid submit', async () => {
      await setup(); const add = vi.spyOn(service, 'addGoal'); await submit();
      expect(add).not.toHaveBeenCalled();
      expect(router.navigate).not.toHaveBeenCalled();
      expect(component.goalForm.controls.name.touched).toBe(true);
      expect(component.goalForm.controls.targetAmount.touched).toBe(true);
      expect(element('#goal-name-error').textContent).toContain('Hedef adı boş bırakılamaz.');
      expect(element('#goal-amount-error').textContent).toContain('Hedef tutarı boş bırakılamaz.');
      expect(element('#goal-name').getAttribute('aria-invalid')).toBe('true');
      expect(element('#goal-amount').getAttribute('aria-describedby')).toBe('goal-amount-error');
      expect(element('#goal-name').classList.contains('goal-form__input--invalid')).toBe(true);
      expect(toast.notification()).toMatchObject({ type: 'warning', title: 'Geçersiz form' });
    });
    it('should show the positive amount error for a negative input', async () => {
      await setup(); fill({ ...validInput, targetAmount: -1 }); await submit();
      expect(element('#goal-amount-error').textContent).toContain('sıfırdan büyük');
    });
    it('should remove validation messages and aria-describedby after correcting values', async () => {
      await setup(); await submit(); fill(); await render();
      expect(fixture.nativeElement.querySelector('.goal-form__error')).toBeNull();
      expect(element('#goal-name').getAttribute('aria-invalid')).toBe('false');
      expect(element('#goal-amount').getAttribute('aria-describedby')).toBeNull();
    });
  });

  describe('Submission and error handling', () => {
    it('should create through native submit and navigate with success toast', async () => {
      await setup(); const add = vi.spyOn(service, 'addGoal'); const update = vi.spyOn(service, 'updateGoal');
      fill(); await submit();
      expect(add).toHaveBeenCalledExactlyOnceWith(validInput);
      expect(update).not.toHaveBeenCalled();
      expect(service.getById(4)).toEqual({ ...validInput, id: 4, savedAmount: 0 });
      expect(toast.notification()).toEqual({ type: 'success', title: 'Ekleme başarılı', message: 'Hedef başarıyla oluşturuldu.' });
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/goals']);
    });
    it('should trim names through the service', async () => {
      await setup(); fill({ ...validInput, name: '  Kamera  ' }); component.onSubmit();
      expect(service.getById(4)?.name).toBe('Kamera');
    });
    it('should update instead of adding in edit mode and preserve savings', async () => {
      await setup('1'); const add = vi.spyOn(service, 'addGoal'); const update = vi.spyOn(service, 'updateGoal');
      fill(); await submit();
      expect(add).not.toHaveBeenCalled();
      expect(update).toHaveBeenCalledExactlyOnceWith(1, validInput);
      expect(service.getById(1)).toEqual({ ...validInput, id: 1, savedAmount: 18000 });
      expect(toast.notification()).toMatchObject({ type: 'success', title: 'Güncelleme başarılı' });
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/goals']);
    });
    it('should not update invalid edit form', async () => {
      await setup('1'); const update = vi.spyOn(service, 'updateGoal'); fill({ ...validInput, name: '' }); await submit();
      expect(update).not.toHaveBeenCalled(); expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should display real service error when target falls below savings', async () => {
      await setup('1'); const before = service.getAll(); fill({ ...validInput, targetAmount: 10000 }); await submit();
      expect(component.submitError()).toBe('Hedef tutarı mevcut birikim miktarından küçük olamaz.');
      expect(element('.goal-form__submit-error').textContent).toContain(component.submitError()!);
      expect(service.getAll()).toEqual(before);
      expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should allow editing target to exactly current savings', async () => {
      await setup('1'); fill({ ...validInput, targetAmount: 18000 }); component.onSubmit();
      expect(service.getById(1)).toMatchObject({ targetAmount: 18000, savedAmount: 18000 });
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/goals']);
    });
    it('should handle goal disappearing after form initialization', async () => {
      await setup('1'); service.deleteGoal(1); fill(); await submit();
      expect(component.submitError()).toBe('Güncellenecek hedef bulunamadı.');
      expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should display a thrown Error and retain input', async () => {
      await setup(); vi.spyOn(service, 'addGoal').mockImplementation(() => { throw new Error('Test service error'); });
      fill(); await submit();
      expect(component.submitError()).toBe('Test service error');
      expect(component.goalForm.getRawValue()).toEqual(validInput);
      expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should handle a non-Error thrown value', async () => {
      await setup(); vi.spyOn(service, 'addGoal').mockImplementation(() => { throw 'Unexpected'; });
      fill(); await submit();
      expect(component.submitError()).toBe('Hedef kaydedilirken beklenmeyen bir hata oluştu.');
      expect(router.navigate).not.toHaveBeenCalled();
    });
    it('should clear previous service error and allow retry', async () => {
      await setup('1'); fill({ ...validInput, targetAmount: 10000 }); await submit();
      expect(component.submitError()).not.toBeNull();
      fill(); await submit();
      expect(component.submitError()).toBeNull();
      expect(fixture.nativeElement.querySelector('.goal-form__submit-error')).toBeNull();
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/goals']);
    });
    it('should clear previous error even when next submission is invalid', async () => {
      await setup('1'); fill({ ...validInput, targetAmount: 10000 }); component.onSubmit();
      component.goalForm.controls.name.setValue(''); component.onSubmit();
      expect(component.submitError()).toBeNull(); expect(router.navigate).not.toHaveBeenCalled();
    });
    it.each([null, '1'])('should cancel without mutating data in mode %s', async id => {
      await setup(id); const before = service.getAll(); fill();
      const add = vi.spyOn(service, 'addGoal'); const update = vi.spyOn(service, 'updateGoal');
      element<HTMLButtonElement>('.goal-form__button--secondary').click();
      expect(add).not.toHaveBeenCalled(); expect(update).not.toHaveBeenCalled();
      expect(service.getAll()).toEqual(before);
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/goals']);
    });
  });
});
