import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Modal } from './modal';
import type { ModalType } from '../../models/modal.model';

interface ModalInputs {
  type: ModalType;
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  showCancelButton: boolean;
}

/**
 * Test kapsamı: Input/Output sözleşmesi, template, benzersiz ID,
 * ARIA, açma/kapatma, guard clause ve native event bağlantıları.
 * Gerçek tarayıcı odağı, top layer, backdrop ve inert davranışı
 * entegrasyon sonrasında manuel tarayıcı testinde doğrulanır.
 */
describe('Modal', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Modal] }).compileComponents();
  });

  function element<T extends HTMLElement>(fixture: ComponentFixture<Modal>, selector: string): T {
    const result = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!result) throw new Error(`Element bulunamadı: ${selector}`);
    return result;
  }

  function setup(inputs: Partial<ModalInputs> = {}) {
    const fixture = TestBed.createComponent(Modal);
    const component = fixture.componentInstance;

    // Required signal input'lar ilk render'dan önce sağlanır.
    const values = { title: 'Örnek başlık', message: 'Örnek açıklama', ...inputs };
    for (const [name, value] of Object.entries(values)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();

    const dialog = element<HTMLDialogElement>(fixture, 'dialog.modal');

    // jsdom sürümüne bağlı olarak Dialog API eksik olabilir.
    // Native metotları yalnızca bu fixture üzerinde taklit ediyoruz.
    // close event'ini senkron tetiklemiyoruz: gerçek tarayıcıda ayrıca zamanlanır.
    const showModal = vi.fn(() => { dialog.setAttribute('open', ''); });
    const close = vi.fn(() => { dialog.removeAttribute('open'); });
    Object.defineProperties(dialog, {
      showModal: { configurable: true, writable: true, value: showModal },
      close: { configurable: true, writable: true, value: close },
    });

    const confirmed = vi.fn();
    const cancelled = vi.fn();
    const closed = vi.fn();
    component.confirmed.subscribe(confirmed);
    component.cancelled.subscribe(cancelled);
    component.closed.subscribe(closed);
    // Output abonelikleri Angular component yok edildiğinde temizlenir.

    return {
      fixture, component, dialog, showModal, close, confirmed, cancelled, closed,
      confirmButton: () => element<HTMLButtonElement>(fixture, '.modal__confirm-button'),
      cancelButton: () => element<HTMLButtonElement>(fixture, '.modal__cancel-button'),
      // Native close olayının ayrı teslim edilmesini temsil eder.
      dispatchClose: () => dialog.dispatchEvent(new Event('close')),
      dispatchCancel: () => {
        const event = new Event('cancel', { cancelable: true });
        dialog.dispatchEvent(event);
        return event;
      },
    };
  }

  describe('Inputs and template', () => {
    it('should create the component with required inputs', () => {
      const { component } = setup();
      expect(component).toBeTruthy();
      expect(component.title()).toBe('Örnek başlık');
      expect(component.message()).toBe('Örnek açıklama');
    });

    it('should provide the default optional input values', () => {
      const { component } = setup();
      expect(component.type()).toBe('info');
      expect(component.confirmText()).toBe('Tamam');
      expect(component.cancelText()).toBe('Vazgeç');
      expect(component.showCancelButton()).toBe(false);
    });

    it('should initially render a closed native dialog', () => {
      const { dialog, showModal } = setup();
      expect(dialog.tagName).toBe('DIALOG');
      expect(dialog.open).toBe(false);
      expect(dialog.hasAttribute('open')).toBe(false);
      expect(showModal).not.toHaveBeenCalled();
    });

    it('should render title and message from inputs', () => {
      const { fixture } = setup({ title: 'İşlem kaydedilemedi!', message: 'Alanları kontrol ediniz.' });
      expect(element(fixture, 'h2.modal__title').textContent?.trim()).toBe('İşlem kaydedilemedi!');
      expect(element(fixture, 'p.modal__message').textContent?.trim()).toBe('Alanları kontrol ediniz.');
    });

    it('should update title and message when parent inputs change', () => {
      const { fixture } = setup();
      fixture.componentRef.setInput('title', 'Yeni başlık');
      fixture.componentRef.setInput('message', 'Yeni açıklama');
      fixture.detectChanges();
      expect(element(fixture, '.modal__title').textContent?.trim()).toBe('Yeni başlık');
      expect(element(fixture, '.modal__message').textContent?.trim()).toBe('Yeni açıklama');
    });

    const variants: [ModalType, string][] = [
      ['error', '✕'], ['warning', '⚠'], ['success', '✓'], ['info', 'ℹ'],
    ];
    it.each(variants)('should render the %s type and its icon', (type, icon) => {
      const { fixture, dialog } = setup({ type });
      expect(dialog.getAttribute('data-type')).toBe(type);
      expect(element(fixture, '.modal__icon').textContent?.trim()).toBe(icon);
      expect(element(fixture, '.modal__icon').getAttribute('aria-hidden')).toBe('true');
    });

    it('should update the data-type and icon when type changes', () => {
      const { fixture, dialog } = setup({ type: 'error' });
      fixture.componentRef.setInput('type', 'success');
      fixture.detectChanges();
      expect(dialog.getAttribute('data-type')).toBe('success');
      expect(element(fixture, '.modal__icon').textContent?.trim()).toBe('✓');
    });

    it('should render the default confirm button without a cancel button', () => {
      const { fixture, confirmButton } = setup();
      expect(confirmButton().textContent?.trim()).toBe('Tamam');
      expect(confirmButton().type).toBe('button');
      expect(fixture.nativeElement.querySelector('.modal__cancel-button')).toBeNull();
    });

    it('should render both enabled buttons with custom labels', () => {
      const { confirmButton, cancelButton } = setup({
        type: 'warning', showCancelButton: true, confirmText: 'Sil', cancelText: 'İptal',
      });
      expect(confirmButton().textContent?.trim()).toBe('Sil');
      expect(cancelButton().textContent?.trim()).toBe('İptal');
      expect(confirmButton().type).toBe('button');
      expect(cancelButton().type).toBe('button');
      expect(confirmButton().disabled).toBe(false);
      expect(cancelButton().disabled).toBe(false);
    });

    it('should show and remove the cancel button when the input changes', () => {
      const { fixture, cancelButton } = setup();
      fixture.componentRef.setInput('showCancelButton', true);
      fixture.detectChanges();
      expect(cancelButton().textContent?.trim()).toBe('Vazgeç');
      fixture.componentRef.setInput('showCancelButton', false);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.modal__cancel-button')).toBeNull();
    });

    it('should keep modal type independent from cancel button visibility', () => {
      const { fixture, dialog, cancelButton } = setup({ type: 'error', showCancelButton: true });
      expect(dialog.getAttribute('data-type')).toBe('error');
      expect(cancelButton()).toBeTruthy();
      fixture.componentRef.setInput('type', 'warning');
      fixture.componentRef.setInput('showCancelButton', false);
      fixture.detectChanges();
      expect(dialog.getAttribute('data-type')).toBe('warning');
      expect(fixture.nativeElement.querySelector('.modal__cancel-button')).toBeNull();
    });
  });

  describe('Accessibility and unique IDs', () => {
    it('should connect ARIA references to actual title and message elements', () => {
      const { component, fixture, dialog } = setup();
      const title = element(fixture, '.modal__title');
      const message = element(fixture, '.modal__message');
      expect(title.id).toBe(component.titleId);
      expect(message.id).toBe(component.messageId);
      expect(dialog.getAttribute('aria-labelledby')).toBe(title.id);
      expect(dialog.getAttribute('aria-describedby')).toBe(message.id);
      expect(title.id).not.toBe(message.id);
    });

    it('should generate distinct IDs for two instances', () => {
      const first = setup();
      const second = setup();
      const ids = [first.component.titleId, first.component.messageId,
        second.component.titleId, second.component.messageId];
      expect(new Set(ids).size).toBe(4);
      for (const instance of [first, second]) {
        expect(instance.component.titleId).toMatch(/^modal-\d+-title$/);
        expect(instance.component.messageId).toBe(instance.component.titleId.replace(/-title$/, '-message'));
        expect(instance.dialog.getAttribute('aria-labelledby')).toBe(instance.component.titleId);
        expect(instance.dialog.getAttribute('aria-describedby')).toBe(instance.component.messageId);
      }
    });

    it('should keep IDs stable after input updates and reopening', () => {
      const { component, fixture, dialog, dispatchClose } = setup();
      const titleId = component.titleId;
      const messageId = component.messageId;
      component.open();
      component.close();
      dispatchClose();
      fixture.componentRef.setInput('title', 'Güncel başlık');
      fixture.detectChanges();
      component.open();
      expect(component.titleId).toBe(titleId);
      expect(component.messageId).toBe(messageId);
      expect(dialog.getAttribute('aria-labelledby')).toBe(titleId);
      expect(dialog.getAttribute('aria-describedby')).toBe(messageId);
    });

    it('should configure autofocus on the only confirm button', () => {
      const { confirmButton } = setup();
      expect(confirmButton().autofocus).toBe(true);
    });

    it('should configure autofocus on cancel instead of confirm when both exist', () => {
      const { confirmButton, cancelButton } = setup({ showCancelButton: true });
      expect(cancelButton().autofocus).toBe(true);
      expect(confirmButton().autofocus).toBe(false);
    });

    it('should update the confirm autofocus property when cancel visibility changes', () => {
      const { fixture, confirmButton, cancelButton } = setup();
      expect(confirmButton().autofocus).toBe(true);
      fixture.componentRef.setInput('showCancelButton', true);
      fixture.detectChanges();
      expect(cancelButton().autofocus).toBe(true);
      expect(confirmButton().autofocus).toBe(false);
      fixture.componentRef.setInput('showCancelButton', false);
      fixture.detectChanges();
      expect(confirmButton().autofocus).toBe(true);
    });
  });

  describe('Open and close methods', () => {
    it('should call native showModal when opening a closed dialog', () => {
      const { component, dialog, showModal } = setup();
      component.open();
      expect(showModal).toHaveBeenCalledTimes(1);
      expect(dialog.open).toBe(true);
    });

    it('should not call showModal again when already open', () => {
      const { component, showModal } = setup();
      component.open();
      component.open();
      expect(showModal).toHaveBeenCalledTimes(1);
    });

    it('should call native close when dialog is open', () => {
      const { component, dialog, close } = setup();
      component.open();
      component.close();
      expect(close).toHaveBeenCalledTimes(1);
      expect(dialog.open).toBe(false);
    });

    it('should not call native close when already closed', () => {
      const { component, close, closed } = setup();
      component.close();
      expect(close).not.toHaveBeenCalled();
      expect(closed).not.toHaveBeenCalled();
    });

    it('should not call native close twice for one opening', () => {
      const { component, close } = setup();
      component.open();
      component.close();
      component.close();
      expect(close).toHaveBeenCalledTimes(1);
    });

    it('should support reopening after a completed close', () => {
      const { component, dialog, showModal, close, dispatchClose } = setup();
      component.open();
      component.close();
      dispatchClose();
      component.open();
      expect(showModal).toHaveBeenCalledTimes(2);
      expect(close).toHaveBeenCalledTimes(1);
      expect(dialog.open).toBe(true);
    });

    it('should not emit action outputs when opening or closing programmatically', () => {
      const { component, confirmed, cancelled, closed, dispatchClose } = setup();
      component.open();
      expect(closed).not.toHaveBeenCalled();
      component.close();
      expect(closed).not.toHaveBeenCalled();
      dispatchClose();
      expect(confirmed).not.toHaveBeenCalled();
      expect(cancelled).not.toHaveBeenCalled();
      expect(closed).toHaveBeenCalledTimes(1);
    });
  });

  describe('Confirmation and cancellation', () => {
    it('should close before notifying the confirmed output', () => {
      const { component, dialog, close, confirmed, cancelled, closed } = setup();
      const states: boolean[] = [];
      component.confirmed.subscribe(() => states.push(dialog.open));
      component.open();
      component.onConfirm();
      expect(states).toEqual([false]);
      expect(close).toHaveBeenCalledTimes(1);
      expect(confirmed).toHaveBeenCalledTimes(1);
      expect(cancelled).not.toHaveBeenCalled();
      expect(closed).not.toHaveBeenCalled();
    });

    it('should ignore confirmation while closed', () => {
      const { component, confirmed, close, cancelled, closed } = setup();
      component.onConfirm();
      expect(close).not.toHaveBeenCalled();
      expect(confirmed).not.toHaveBeenCalled();
      expect(cancelled).not.toHaveBeenCalled();
      expect(closed).not.toHaveBeenCalled();
    });

    it('should prevent duplicate confirmation for the same opening', () => {
      const { component, confirmed, close } = setup();
      component.open();
      component.onConfirm();
      component.onConfirm();
      expect(confirmed).toHaveBeenCalledTimes(1);
      expect(close).toHaveBeenCalledTimes(1);
    });

    it('should run confirmation through the confirm button click binding', () => {
      const { component, confirmButton, dialog, confirmed, cancelled, closed, dispatchClose } = setup();
      component.open();
      confirmButton().click();
      expect(dialog.open).toBe(false);
      expect(confirmed).toHaveBeenCalledTimes(1);
      expect(cancelled).not.toHaveBeenCalled();
      dispatchClose();
      expect(closed).toHaveBeenCalledTimes(1);
    });

    it('should close before notifying the cancelled output', () => {
      const { component, dialog, close, cancelled, confirmed, closed } = setup();
      const states: boolean[] = [];
      component.cancelled.subscribe(() => states.push(dialog.open));
      component.open();
      component.onCancel();
      expect(states).toEqual([false]);
      expect(close).toHaveBeenCalledTimes(1);
      expect(cancelled).toHaveBeenCalledTimes(1);
      expect(confirmed).not.toHaveBeenCalled();
      expect(closed).not.toHaveBeenCalled();
    });

    it('should ignore cancellation while closed', () => {
      const { component, cancelled, close, confirmed, closed } = setup();
      component.onCancel();
      expect(close).not.toHaveBeenCalled();
      expect(cancelled).not.toHaveBeenCalled();
      expect(confirmed).not.toHaveBeenCalled();
      expect(closed).not.toHaveBeenCalled();
    });

    it('should prevent duplicate cancellation for the same opening', () => {
      const { component, cancelled, close } = setup();
      component.open();
      component.onCancel();
      component.onCancel();
      expect(cancelled).toHaveBeenCalledTimes(1);
      expect(close).toHaveBeenCalledTimes(1);
    });

    it('should run cancellation through the cancel button click binding', () => {
      const { component, cancelButton, dialog, cancelled, confirmed, closed, dispatchClose } = setup({ showCancelButton: true });
      component.open();
      cancelButton().click();
      expect(dialog.open).toBe(false);
      expect(cancelled).toHaveBeenCalledTimes(1);
      expect(confirmed).not.toHaveBeenCalled();
      dispatchClose();
      expect(closed).toHaveBeenCalledTimes(1);
    });

    it('should not emit cancellation after confirmation closes the dialog', () => {
      const { component, confirmed, cancelled } = setup();
      component.open();
      component.onConfirm();
      component.onCancel();
      expect(confirmed).toHaveBeenCalledTimes(1);
      expect(cancelled).not.toHaveBeenCalled();
    });

    it('should not emit confirmation after cancellation closes the dialog', () => {
      const { component, confirmed, cancelled } = setup();
      component.open();
      component.onCancel();
      component.onConfirm();
      expect(cancelled).toHaveBeenCalledTimes(1);
      expect(confirmed).not.toHaveBeenCalled();
    });
  });

  describe('Native cancel and close events', () => {
    it('should prevent default native cancellation and reuse onCancel', () => {
      const { component, dialog, cancelled, confirmed, close, dispatchCancel } = setup({ showCancelButton: true });
      const onCancel = vi.spyOn(component, 'onCancel');
      component.open();
      const event = dispatchCancel();
      expect(event.defaultPrevented).toBe(true);
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(close).toHaveBeenCalledTimes(1);
      expect(dialog.open).toBe(false);
      expect(cancelled).toHaveBeenCalledTimes(1);
      expect(confirmed).not.toHaveBeenCalled();
    });

    it('should handle native cancellation even when the cancel button is hidden', () => {
      const { component, dialog, cancelled, confirmed, dispatchCancel } = setup({ showCancelButton: false });
      component.open();
      expect(dispatchCancel().defaultPrevented).toBe(true);
      expect(dialog.open).toBe(false);
      expect(cancelled).toHaveBeenCalledTimes(1);
      expect(confirmed).not.toHaveBeenCalled();
    });

    it('should not repeat cancellation if another cancel event arrives while closed', () => {
      const { component, cancelled, close, dispatchCancel } = setup();
      component.open();
      dispatchCancel();
      dispatchCancel();
      expect(cancelled).toHaveBeenCalledTimes(1);
      expect(close).toHaveBeenCalledTimes(1);
    });

    it('should emit closed through the native close event binding without calling close again', () => {
      const { component, close, confirmed, cancelled, closed, dispatchClose } = setup();
      component.open();
      component.close();
      expect(closed).not.toHaveBeenCalled();
      dispatchClose();
      expect(close).toHaveBeenCalledTimes(1);
      expect(closed).toHaveBeenCalledTimes(1);
      expect(confirmed).not.toHaveBeenCalled();
      expect(cancelled).not.toHaveBeenCalled();
    });

    it('should deliver confirmed before the subsequent native close notification', () => {
      const { component, dispatchClose } = setup();
      const events: string[] = [];
      component.confirmed.subscribe(() => events.push('confirmed'));
      component.closed.subscribe(() => events.push('closed'));
      component.open();
      component.onConfirm();
      expect(events).toEqual(['confirmed']);
      dispatchClose();
      expect(events).toEqual(['confirmed', 'closed']);
    });

    it('should deliver cancelled before the subsequent native close notification', () => {
      const { component, dispatchCancel, dispatchClose } = setup();
      const events: string[] = [];
      component.cancelled.subscribe(() => events.push('cancelled'));
      component.closed.subscribe(() => events.push('closed'));
      component.open();
      dispatchCancel();
      expect(events).toEqual(['cancelled']);
      dispatchClose();
      expect(events).toEqual(['cancelled', 'closed']);
    });

    it('should emit one action and one close notification per completed cycle', () => {
      const { component, confirmed, cancelled, closed, close, dispatchClose } = setup();
      component.open();
      component.onConfirm();
      dispatchClose();
      component.open();
      component.onCancel();
      dispatchClose();
      expect(confirmed).toHaveBeenCalledTimes(1);
      expect(cancelled).toHaveBeenCalledTimes(1);
      expect(closed).toHaveBeenCalledTimes(2);
      expect(close).toHaveBeenCalledTimes(2);
    });
  });
});
