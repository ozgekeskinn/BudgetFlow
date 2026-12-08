import { DestroyRef, Service, inject, signal } from '@angular/core';
import type { ToastNotification, ToastType } from '../models/toast.model';

@Service()
export class ToastService {
  private readonly current = signal<ToastNotification | null>(null);

  readonly notification = this.current.asReadonly();

  private timer: ReturnType<typeof setTimeout> | undefined;

  private readonly duration = 5000;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.clearTimer());
  }

  show(type: ToastType, title: string, message: string): void {
    this.clearTimer();

    this.current.set({ type, title, message });

    this.timer = setTimeout(() => this.dismiss(), this.duration);
  }

  success(message: string): void {
    this.show('success', 'İşlem başarılı!', message);
  }

  dismiss(): void {
    this.clearTimer();
    this.current.set(null);
  }

  private clearTimer(): void {
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }
}
