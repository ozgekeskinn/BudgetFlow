import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Toast } from './toast';
import { ToastService } from '../../services/toast-service';

describe('Toast', () => {
  let fixture: ComponentFixture<Toast>;
  let service: ToastService;
  let root: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [Toast] }).compileComponents();
    service = TestBed.inject(ToastService);
    fixture = TestBed.createComponent(Toast);
    root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  });

  afterEach(() => service.dismiss());

  it('başlangıçta yalnızca boş live region vardır', () => {
    expect(root.querySelector('[role="status"]')).not.toBeNull();
    expect(root.querySelector('.toast--visible')).toBeNull();
    expect(root.querySelector('.toast__close-button')).toBeNull();
  });

  it('başarı bildirimini başlık ve mesajla gösterir', () => {
    service.success('Yeni işlem kaydınız oluşturuldu.');
    fixture.detectChanges();
    expect(root.querySelector('.toast--visible')?.getAttribute('data-type')).toBe('success');
    expect(root.querySelector('.toast__title')?.textContent?.trim()).toBe('İşlem başarılı!');
    expect(root.querySelector('.toast__message')?.textContent?.trim()).toBe('Yeni işlem kaydınız oluşturuldu.');
  });

  it('live region aynı DOM elementi olarak kalır', () => {
    const region = root.querySelector('[role="status"]');
    service.success('Test');
    fixture.detectChanges();
    expect(root.querySelector('[role="status"]')).toBe(region);
    expect(region?.getAttribute('aria-live')).toBe('polite');
    expect(region?.getAttribute('aria-atomic')).toBe('true');
    expect(root.querySelector('.toast__icon')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('kapatma butonu bildirimi kapatır', () => {
    service.success('Test');
    fixture.detectChanges();
    const button = root.querySelector<HTMLButtonElement>('.toast__close-button')!;
    expect(button.type).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Bildirimi kapat');
    button.click();
    fixture.detectChanges();
    expect(service.notification()).toBeNull();
    expect(root.querySelector('.toast--visible')).toBeNull();
  });

  it.each([
    ['success', '✓'], ['error', '✕'], ['warning', '⚠'], ['info', 'ℹ'],
  ] as const)('%s türünün ikonunu ve attribute değerini gösterir', (type, icon) => {
    service.show(type, 'Başlık', 'Mesaj');
    fixture.detectChanges();
    expect(root.querySelector('.toast')?.getAttribute('data-type')).toBe(type);
    expect(root.querySelector('.toast__icon')?.textContent?.trim()).toBe(icon);
  });
});
