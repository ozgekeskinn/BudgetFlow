export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastNotification {
  readonly type: ToastType;
  readonly title: string;
  readonly message: string;
}
