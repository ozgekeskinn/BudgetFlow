import { Component, input, output, viewChild, ElementRef } from '@angular/core';
import type { ModalType } from '../../models/modal.model';

@Component({
  imports: [],
  selector: 'app-modal',
  styleUrl: './modal.css',
  templateUrl: './modal.html',
})
export class Modal {
  private static nextId: number = 1;

  private readonly modalId: string = `modal-${Modal.nextId++}`;

  readonly titleId: string = `${this.modalId}-title`;
  readonly messageId: string = `${this.modalId}-message`;

  readonly type = input<ModalType>('info');
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmText = input<string>('Tamam');
  readonly cancelText = input<string>('Vazgeç');
  readonly showCancelButton = input<boolean>(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();
  readonly closed = output<void>();

  private readonly dialogRef = viewChild.required<ElementRef<HTMLDialogElement>>('dialogRef');

  open(): void {
    const dialog: HTMLDialogElement = this.dialogRef().nativeElement;
    if (dialog.open) return;
    dialog.showModal();
  }

  close(): void {
    const dialog: HTMLDialogElement = this.dialogRef().nativeElement;
    if (!dialog.open) return;
    dialog.close();
  }

  onConfirm(): void {
    const dialog: HTMLDialogElement = this.dialogRef().nativeElement;
    if (!dialog.open) return;

    this.close();
    this.confirmed.emit();
  }

  onCancel(): void {
    const dialog: HTMLDialogElement = this.dialogRef().nativeElement;
    if (!dialog.open) return;
    this.close();
    this.cancelled.emit();
  }

  onDialogCancel(event: Event): void {
    event.preventDefault();
    this.onCancel();
  }

  onDialogClose(): void {
    this.closed.emit();
  }
}
