import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Goals } from './goals';
import { GoalService } from '../../services/goal-service';
import { ToastService } from '../../services/toast-service';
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

describe('Goals', () => {
  let fixture: ComponentFixture<Goals>;
  let component: Goals;
  let service: GoalService;
  let toast: ToastService;
  let router: Router;
  let dialog: HTMLDialogElement;

  function element<T extends HTMLElement = HTMLElement>(
    selector: string,
    root: ParentNode = fixture.nativeElement,
  ): T {
    const result = root.querySelector<T>(selector);
    if (!result) throw new Error(`Element bulunamadı: ${selector}`);
    return result;
  }
  function cards(): HTMLElement[] {
    return Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.goal-card'),
    );
  }
  function card(name: string): HTMLElement {
    const result = cards().find(
      (c) => c.querySelector('.goal-card__name')?.textContent?.trim() === name,
    );
    if (!result) throw new Error(`Hedef kartı bulunamadı: ${name}`);
    return result;
  }
  function summary(id: number) {
    const result = component.goalSummaries().find((g) => g.id === id);
    if (!result) throw new Error(`Hedef bulunamadı: ${id}`);
    return result;
  }
  function summaryValues(): string[] {
    return Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll(
        '.goals__summary-grid .summary-card__value',
      ),
    ).map((e) => e.textContent?.trim() ?? '');
  }
  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
  async function openSavings(id = 1): Promise<void> {
    component.onOpenSavings(id);
    await render();
  }
  async function submitSavings(): Promise<Event> {
    const event = new Event('submit', { bubbles: true, cancelable: true });
    element('form.savings-form').dispatchEvent(event);
    await render();
    return event;
  }
  function deleteAll(): void {
    service.getAll().forEach((g) => service.deleteGoal(g.id));
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Goals],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(Goals);
    component = fixture.componentInstance;
    service = TestBed.inject(GoalService);
    toast = TestBed.inject(ToastService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    await render();
    dialog = element<HTMLDialogElement>('dialog.modal');
    // Emulate the native dialog API in jsdom, as in the existing Budgets tests.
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

  describe('Derived state and summary cards', () => {
    it('should expose service goals', () => expect(component.goals()).toEqual(service.getAll()));
    it.each([
      [1, 12000, 60, false],
      [2, 15000, 25, false],
      [3, 0, 100, true],
    ] as const)('should calculate goal %i summary', (id, remaining, percentage, isCompleted) => {
      expect(summary(id)).toMatchObject({ ...service.getById(id), remaining, isCompleted });
      expect(summary(id).percentage).toBeCloseTo(percentage, 8);
    });
    it('should calculate initial totals and labels', () => {
      expect([
        component.totalGoals(),
        component.totalSavings(),
        component.completedGoals(),
      ]).toEqual([3, 38000, 1]);
      expect(summaryValues()[1]).toBe('38.000,00 ₺');
      expect(component.completedGoalsLabel()).toBe('1 / 3');
    });
    it('should render the three reusable summary cards with initial values', () => {
      expect(summaryValues()).toEqual(['3', '38.000,00 ₺', '1 / 3']);
      expect(
        Array.from(
          (fixture.nativeElement as HTMLElement).querySelectorAll(
            '.goals__summary-grid .summary-card',
          ),
        ).map((e) => e.getAttribute('data-color')),
      ).toEqual(['blue', 'green', 'purple']);
    });
    it('should render mock goal cards and progress values', () => {
      expect(cards()).toHaveLength(3);
      expect(cards().map((c) => c.querySelector('.goal-card__name')?.textContent?.trim())).toEqual([
        'Yeni Bilgisayar',
        'Tatil',
        'Acil Durum Fonu',
      ]);
      expect(cards().map((c) => element<HTMLProgressElement>('progress', c).value)).toEqual([
        60, 25, 100,
      ]);
      expect(element<HTMLProgressElement>('progress', cards()[0]).max).toBe(100);
      expect(element('progress', cards()[0]).getAttribute('aria-label')).toContain(
        'Yeni Bilgisayar',
      );
    });
    it('formats the saved amount, target and remaining amount in a goal card', () => {
      const first = card('Yeni Bilgisayar');
      expect(element('.goal-card__saved', first).textContent?.trim()).toBe('18.000,00 ₺');
      expect(element('.goal-card__target', first).textContent?.trim()).toBe('Hedef: 30.000,00 ₺');
      expect(element('.goal-card__remaining strong', first).textContent?.trim()).toBe(
        '12.000,00 ₺',
      );
    });
    it('formats zero remaining amount for a completed goal', () => {
      expect(
        element('.goal-card__remaining strong', card('Acil Durum Fonu')).textContent?.trim(),
      ).toBe('0,00 ₺');
    });
    it('formats the maximum savings hint and updates it with actual savings', async () => {
      await openSavings(1);
      expect(element('.savings-form__hint strong').textContent?.trim()).toBe('12.000,00 ₺');
      service.addSavings(1, 250.5);
      await render();
      expect(element('.savings-form__hint strong').textContent?.trim()).toBe('11.749,50 ₺');
      expect(element('.goal-card__saved', card('Yeni Bilgisayar')).textContent?.trim()).toBe(
        '18.250,50 ₺',
      );
    });
    it('should show completion styling without an add-savings button for completed goals', () => {
      const completed = card('Acil Durum Fonu');
      expect(completed.classList.contains('goal-card--completed')).toBe(true);
      expect(element('.goal-card__completed-message', completed).textContent).toContain(
        'Hedef Tamamlandı',
      );
      expect(completed.querySelector('.goal-card__add-savings')).toBeNull();
      expect(card('Tatil').classList.contains('goal-card--completed')).toBe(false);
    });
    it('should react to a new goal', async () => {
      const goal = service.addGoal({ name: 'Kamera', targetAmount: 1000 });
      await render();
      expect(summary(goal.id)).toMatchObject({
        remaining: 1000,
        percentage: 0,
        isCompleted: false,
      });
      expect(summaryValues()).toEqual(['4', '38.000,00 ₺', '1 / 4']);
      expect(card('Kamera')).toBeTruthy();
    });
    it('should react to changed target and name', async () => {
      service.updateGoal(1, { name: 'Laptop', targetAmount: 40000 });
      await render();
      expect(summary(1)).toMatchObject({ name: 'Laptop', remaining: 22000, percentage: 45 });
      expect(card('Laptop')).toBeTruthy();
    });
    it('should react to an edited target completing a goal', async () => {
      service.updateGoal(1, { name: 'Yeni Bilgisayar', targetAmount: 18000 });
      await render();
      expect(summary(1).isCompleted).toBe(true);
      expect(summaryValues()).toEqual(['3', '38.000,00 ₺', '2 / 3']);
    });
    it('should react to a completed goal reopening', async () => {
      service.updateGoal(3, { name: 'Acil Durum Fonu', targetAmount: 20000 });
      await render();
      expect(summary(3)).toMatchObject({ remaining: 5000, percentage: 75, isCompleted: false });
      expect(component.completedGoalsLabel()).toBe('0 / 3');
      expect(card('Acil Durum Fonu').querySelector('.goal-card__add-savings')).not.toBeNull();
    });
    it('should format decimal savings with Turkish number formatting', async () => {
      service.addSavings(1, 0.25);
      await render();
      expect(component.totalSavings()).toBe(38000.25);
      expect(summaryValues()[1]).toBe('38.000,25 ₺');
    });
    it('should handle an empty goal list with zero totals', async () => {
      deleteAll();
      await render();
      expect(component.goalSummaries()).toEqual([]);
      expect(summaryValues()).toEqual(['0', '0,00 ₺', '0 / 0']);
      expect(cards()).toHaveLength(0);
      expect(element('.goals__empty').textContent).toContain('Henüz bir finansal hedefin yok');
    });
  });

  describe('Navigation', () => {
    it('should navigate to add from header button', () => {
      element<HTMLButtonElement>('.goals-page__header button').click();
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/goals/add']);
    });
    it('should navigate to edit from the selected card', () => {
      element<HTMLButtonElement>('.goal-card__action--edit', card('Tatil')).click();
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/goals/edit', 2]);
    });
    it('should navigate to add from empty state', async () => {
      deleteAll();
      await render();
      element<HTMLButtonElement>('.goals__empty button').click();
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith(['/goals/add']);
    });
  });

  describe('Delete confirmation and state cleanup', () => {
    it('should open the confirmation modal without deleting', () => {
      const remove = vi.spyOn(service, 'deleteGoal');
      element<HTMLButtonElement>('.goal-card__action--delete', card('Tatil')).click();
      expect(component.pendingDeleteId).toBe(2);
      expect(dialog.open).toBe(true);
      expect(dialog.showModal).toHaveBeenCalledTimes(1);
      expect(remove).not.toHaveBeenCalled();
    });
    it('should ignore another delete request while confirmation is pending', () => {
      component.onDeleteGoal(1);
      component.onDeleteGoal(2);
      expect(component.pendingDeleteId).toBe(1);
      expect(dialog.showModal).toHaveBeenCalledTimes(1);
    });
    it('should cancel without changing service data', async () => {
      const before = service.getAll();
      component.onDeleteGoal(1);
      element<HTMLButtonElement>('.modal__cancel-button').click();
      await render();
      expect(dialog.open).toBe(false);
      expect(component.pendingDeleteId).toBeNull();
      expect(service.getAll()).toEqual(before);
    });
    it('should cancel when native dialog cancel event fires', async () => {
      const before = service.getAll();
      component.onDeleteGoal(1);
      const event = new Event('cancel', { cancelable: true });
      dialog.dispatchEvent(event);
      await render();
      expect(event.defaultPrevented).toBe(true);
      expect(dialog.open).toBe(false);
      expect(component.pendingDeleteId).toBeNull();
      expect(service.getAll()).toEqual(before);
    });
    it('should delete on confirm and refresh cards and summaries', async () => {
      component.onDeleteGoal(3);
      element<HTMLButtonElement>('.modal__confirm-button').click();
      await render();
      expect(service.getById(3)).toBeUndefined();
      expect(dialog.open).toBe(false);
      expect(component.pendingDeleteId).toBeNull();
      expect(cards()).toHaveLength(2);
      expect(summaryValues()).toEqual(['2', '23.000,00 ₺', '0 / 2']);
      expect(toast.notification()).toEqual({
        type: 'success',
        title: 'Silme başarılı',
        message: 'Hedef başarıyla silindi.',
      });
    });
    it('should ignore confirmation without a pending ID', () => {
      const remove = vi.spyOn(service, 'deleteGoal');
      component.onConfirmDelete();
      expect(remove).not.toHaveBeenCalled();
      expect(toast.notification()).toBeNull();
    });
    it('should report a goal that disappears before confirmation', async () => {
      component.onDeleteGoal(1);
      service.deleteGoal(1);
      element<HTMLButtonElement>('.modal__confirm-button').click();
      await render();
      expect(component.pendingDeleteId).toBeNull();
      expect(toast.notification()).toEqual({
        type: 'error',
        title: 'Silme başarısız',
        message: 'Silinecek hedef bulunamadı.',
      });
    });
    it('should clear the savings form when its own goal is deleted and still show success', async () => {
      await openSavings(1);
      component.savingsAmount.setValue(5000);
      component.savingsError.set('Previous error');
      component.onDeleteGoal(1);
      element<HTMLButtonElement>('.modal__confirm-button').click();
      await render();
      expect(component.activeSavingsGoalId()).toBeNull();
      expect(component.savingsAmount.value).toBeNull();
      expect(component.savingsError()).toBeNull();
      expect(fixture.nativeElement.querySelector('.savings-form')).toBeNull();
      expect(toast.notification()).toMatchObject({ type: 'success', title: 'Silme başarılı' });
    });
    it('should preserve another goal’s open savings form when deleting a different goal', async () => {
      await openSavings(1);
      component.savingsAmount.setValue(5000);
      component.onDeleteGoal(2);
      element<HTMLButtonElement>('.modal__confirm-button').click();
      await render();
      expect(component.activeSavingsGoalId()).toBe(1);
      expect(component.savingsAmount.value).toBe(5000);
      expect(card('Yeni Bilgisayar').querySelector('.savings-form')).not.toBeNull();
    });
    it('should preserve open savings form after canceled deletion', async () => {
      await openSavings(1);
      component.savingsAmount.setValue(2000);
      component.onDeleteGoal(1);
      element<HTMLButtonElement>('.modal__cancel-button').click();
      await render();
      expect(service.getById(1)).toBeDefined();
      expect(component.activeSavingsGoalId()).toBe(1);
      expect(component.savingsAmount.value).toBe(2000);
    });
  });

  describe('Savings form lifecycle', () => {
    it('should start with no open form or error', () => {
      expect(component.activeSavingsGoalId()).toBeNull();
      expect(component.savingsAmount.value).toBeNull();
      expect(component.savingsError()).toBeNull();
      expect(fixture.nativeElement.querySelector('.savings-form')).toBeNull();
    });
    it('should open the selected goal form using its button', async () => {
      element<HTMLButtonElement>('.goal-card__add-savings', card('Tatil')).click();
      await render();
      expect(component.activeSavingsGoalId()).toBe(2);
      expect(card('Tatil').querySelector('#savings-amount-2')).not.toBeNull();
      expect(card('Yeni Bilgisayar').querySelector('.savings-form')).toBeNull();
      expect(element('.savings-form__hint').textContent).toContain('15.000');
    });
    it('should reject opening a missing goal', () => {
      component.onOpenSavings(999);
      expect(component.activeSavingsGoalId()).toBeNull();
      expect(toast.notification()).toMatchObject({ type: 'error', title: 'Hedef bulunamadı' });
    });
    it('should reject opening a completed goal', () => {
      component.onOpenSavings(3);
      expect(component.activeSavingsGoalId()).toBeNull();
      expect(toast.notification()).toMatchObject({ type: 'warning', title: 'Hedef tamamlandı' });
    });
    it('should reset values and errors when switching to another goal', async () => {
      await openSavings(1);
      component.savingsAmount.setValue(1000);
      component.savingsAmount.markAsTouched();
      component.savingsError.set('Previous error');
      await openSavings(2);
      expect(component.activeSavingsGoalId()).toBe(2);
      expect(component.savingsAmount.value).toBeNull();
      expect(component.savingsAmount.touched).toBe(false);
      expect(component.savingsError()).toBeNull();
      expect(fixture.nativeElement.querySelectorAll('.savings-form')).toHaveLength(1);
      expect(card('Yeni Bilgisayar').querySelector('.savings-form')).toBeNull();
    });
    it('should cancel and reset form without saving', async () => {
      await openSavings(1);
      const before = service.getAll();
      component.savingsAmount.setValue(5000);
      component.savingsError.set('Error');
      element<HTMLButtonElement>('.savings-form__actions button[type="button"]').click();
      await render();
      expect(component.activeSavingsGoalId()).toBeNull();
      expect(component.savingsAmount.value).toBeNull();
      expect(component.savingsError()).toBeNull();
      expect(service.getAll()).toEqual(before);
    });
    it('should bind native number input and label', async () => {
      await openSavings(1);
      const input = element<HTMLInputElement>('#savings-amount-1');
      input.value = '5000.5';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      expect(component.savingsAmount.value).toBe(5000.5);
      expect(element<HTMLLabelElement>('label[for="savings-amount-1"]').htmlFor).toBe(input.id);
    });
  });

  describe('Savings submission and errors', () => {
    it('should ignore submission when no form is open', () => {
      const add = vi.spyOn(service, 'addSavings');
      component.onSubmitSavings();
      expect(add).not.toHaveBeenCalled();
    });
    it.each([null, 0, -1, NaN, Infinity, -Infinity])(
      'should reject invalid savings %s before service call',
      async (amount) => {
        await openSavings(1);
        const add = vi.spyOn(service, 'addSavings');
        const before = service.getAll();
        component.savingsAmount.setValue(amount);
        component.onSubmitSavings();
        expect(add).not.toHaveBeenCalled();
        expect(service.getAll()).toEqual(before);
        expect(component.savingsAmount.touched).toBe(true);
        expect(component.activeSavingsGoalId()).toBe(1);
        expect(toast.notification()).toMatchObject({ type: 'warning', title: 'Geçersiz tutar' });
      },
    );
    it('should expose required error and accessibility attributes after empty submit', async () => {
      await openSavings(1);
      const event = await submitSavings();
      expect(event.defaultPrevented).toBe(true);
      expect(element('#savings-error-1').textContent).toContain('Birikim tutarı boş bırakılamaz.');
      const input = element('#savings-amount-1');
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toBe('savings-error-1');
      expect(input.classList.contains('savings-form__input--invalid')).toBe(true);
    });
    it('should show positive amount error and remove it after correction', async () => {
      await openSavings(1);
      component.savingsAmount.setValue(-5);
      await submitSavings();
      expect(element('#savings-error-1').textContent).toContain('sıfırdan büyük');
      component.savingsAmount.setValue(100);
      await render();
      expect(fixture.nativeElement.querySelector('#savings-error-1')).toBeNull();
      expect(element('#savings-amount-1').getAttribute('aria-describedby')).toBeNull();
    });
    it('should add savings on submit and update summary and progress', async () => {
      await openSavings(1);
      const add = vi.spyOn(service, 'addSavings');
      component.savingsAmount.setValue(5000);
      const event = await submitSavings();
      expect(event.defaultPrevented).toBe(true);
      expect(add).toHaveBeenCalledExactlyOnceWith(1, 5000);
      expect(summary(1)).toMatchObject({ savedAmount: 23000, remaining: 7000, isCompleted: false });
      expect(summary(1).percentage).toBeCloseTo((23000 / 30000) * 100, 8);
      expect(summaryValues()).toEqual(['3', '43.000,00 ₺', '1 / 3']);
      expect(component.activeSavingsGoalId()).toBeNull();
      expect(component.savingsAmount.value).toBeNull();
      expect(toast.notification()).toMatchObject({ type: 'success', title: 'Birikim eklendi' });
    });
    it('should complete the goal with exactly the remaining amount', async () => {
      await openSavings(1);
      component.savingsAmount.setValue(12000);
      await submitSavings();
      expect(summary(1)).toMatchObject({
        savedAmount: 30000,
        remaining: 0,
        percentage: 100,
        isCompleted: true,
      });
      expect(summaryValues()).toEqual(['3', '50.000,00 ₺', '2 / 3']);
      const completed = card('Yeni Bilgisayar');
      expect(completed.classList.contains('goal-card--completed')).toBe(true);
      expect(completed.querySelector('.goal-card__add-savings')).toBeNull();
      expect(completed.querySelector('.savings-form')).toBeNull();
      expect(toast.notification()).toMatchObject({ type: 'success', title: 'Hedef tamamlandı!' });
    });
    it('should show overshoot error without closing or mutating the form', async () => {
      await openSavings(1);
      const before = service.getAll();
      component.savingsAmount.setValue(15000);
      await submitSavings();
      expect(component.savingsError()).toBe('Eklenen birikim hedef tutarını aşamaz.');
      expect(element('.savings-form__service-error').textContent).toContain(
        component.savingsError()!,
      );
      expect(component.activeSavingsGoalId()).toBe(1);
      expect(component.savingsAmount.value).toBe(15000);
      expect(service.getAll()).toEqual(before);
      expect(toast.notification()).toBeNull();
    });
    it('should allow retry after service rejection', async () => {
      await openSavings(1);
      component.savingsAmount.setValue(15000);
      await submitSavings();
      component.savingsAmount.setValue(1000);
      await submitSavings();
      expect(component.savingsError()).toBeNull();
      expect(component.activeSavingsGoalId()).toBeNull();
      expect(service.getById(1)?.savedAmount).toBe(19000);
    });
    it('should clear old service error on invalid retry', async () => {
      await openSavings(1);
      component.savingsAmount.setValue(15000);
      await submitSavings();
      component.savingsAmount.setValue(null);
      await submitSavings();
      expect(component.savingsError()).toBeNull();
      expect(component.activeSavingsGoalId()).toBe(1);
    });
    it('should report missing goal if it disappears before submission', async () => {
      await openSavings(1);
      service.deleteGoal(1);
      component.savingsAmount.setValue(1000);
      component.onSubmitSavings();
      expect(component.savingsError()).toBe('Birikim eklenecek hedef bulunamadı.');
      expect(toast.notification()).toBeNull();
    });
    it('should handle completion in service after form was opened', async () => {
      await openSavings(1);
      service.addSavings(1, 12000);
      component.savingsAmount.setValue(1000);
      component.onSubmitSavings();
      expect(component.savingsError()).toBe('Tamamlanmış hedefe birikim eklenemez.');
      expect(service.getById(1)?.savedAmount).toBe(30000);
    });
    it('should show message from a thrown Error', async () => {
      await openSavings(1);
      vi.spyOn(service, 'addSavings').mockImplementation(() => {
        throw new Error('Service error');
      });
      component.savingsAmount.setValue(100);
      await submitSavings();
      expect(component.savingsError()).toBe('Service error');
      expect(component.activeSavingsGoalId()).toBe(1);
    });
    it('should show fallback message for non-Error thrown value', async () => {
      await openSavings(1);
      vi.spyOn(service, 'addSavings').mockImplementation(() => {
        throw 'Unexpected';
      });
      component.savingsAmount.setValue(100);
      await submitSavings();
      expect(component.savingsError()).toBe('Birikim eklenirken beklenmeyen bir hata oluştu.');
    });
  });
});
