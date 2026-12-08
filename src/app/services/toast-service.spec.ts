import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastService } from './toast-service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToastService);
  });

  afterEach(() => {
    service.dismiss();
    vi.useRealTimers();
  });

  it('başlangıçta bildirim yoktur', () => {
    expect(service.notification()).toBeNull();
  });

  it('success doğru bildirim modelini oluşturur', () => {
    service.success('Yeni işlem kaydınız oluşturuldu.');
    expect(service.notification()).toEqual({
      type: 'success', title: 'İşlem başarılı!', message: 'Yeni işlem kaydınız oluşturuldu.',
    });
  });

  it.each(['success', 'error', 'warning', 'info'] as const)('show %s türünü destekler', (type) => {
    service.show(type, 'Başlık', 'Açıklama');
    expect(service.notification()).toEqual({ type, title: 'Başlık', message: 'Açıklama' });
  });

  it('bildirim 5000 ms sonra otomatik kapanır', () => {
    service.success('Test');
    vi.advanceTimersByTime(4999);
    expect(service.notification()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(service.notification()).toBeNull();
  });

  it('yeni toast eskisini değiştirir ve süreyi yeniden başlatır', () => {
    service.success('İlk');
    vi.advanceTimersByTime(4000);
    service.success('İkinci');
    vi.advanceTimersByTime(1000);
    expect(service.notification()?.message).toBe('İkinci');
    vi.advanceTimersByTime(3999);
    expect(service.notification()?.message).toBe('İkinci');
    vi.advanceTimersByTime(1);
    expect(service.notification()).toBeNull();
  });

  it('manuel kapatma timerı temizler ve sonraki bildirimi etkilemez', () => {
    service.success('İlk');
    vi.advanceTimersByTime(2000);
    service.dismiss();
    expect(service.notification()).toBeNull();
    service.success('İkinci');
    vi.advanceTimersByTime(3000);
    expect(service.notification()?.message).toBe('İkinci');
    vi.advanceTimersByTime(2000);
    expect(service.notification()).toBeNull();
  });

  it('kapalı bildirimde dismiss tekrar çağrılabilir', () => {
    service.dismiss();
    service.dismiss();
    expect(service.notification()).toBeNull();
  });
});
