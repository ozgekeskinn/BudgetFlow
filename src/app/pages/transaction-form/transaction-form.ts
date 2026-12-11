import { Component, inject, signal, viewChild } from '@angular/core';
import {
  FormGroup,
  FormControl,
  ReactiveFormsModule,
  Validators,
  type AbstractControl,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  type TransactionType,
  type TransactionCategory,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  type TransactionInput,
  type Transaction,
} from '../../models/transaction.model';
import { DATE_PATTERN } from '../../constants/validation';

import { whitespaceValidator, positiveAmountValidator } from '../../validators/common.validators';

import {
  transactionTypeValidator,
  validDateValidator,
  categoryCompatibilityValidator,
} from '../../validators/transaction.validators';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TransactionService } from '../../services/transaction-service';

import { isIncomeCategory, isExpenseCategory } from '../../utils/transaction.utils';
import { parsePositiveIntegerId } from '../../utils/id.utils';
import { Modal } from '../../components/modal/modal';

import { ToastService } from '../../services/toast-service';

import { CategoryPipe } from '../../pipes/category-pipe';

import { shouldShowError } from '../../utils/form.utils';

export type TransactionLoadError = 'invalid-id' | 'not-found';

@Component({
  imports: [ReactiveFormsModule, Modal, CategoryPipe],
  selector: 'app-transaction-form',
  styleUrl: './transaction-form.css',
  templateUrl: './transaction-form.html',
})
export class TransactionForm {
  private route = inject(ActivatedRoute);
  private readonly transactionService = inject(TransactionService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  transactionId: string | null = this.route.snapshot.paramMap.get('id');

  readonly parsedTransactionId: number | null = parsePositiveIntegerId(this.transactionId);

  isEditMode: boolean = this.transactionId !== null;

  readonly existingTransaction: Transaction | undefined;

  pageTitle: string = this.isEditMode ? 'İşlem Düzenle' : 'İşlem Ekle';

  pageDescription: string = this.isEditMode
    ? 'Mevcut gelir veya gider kaydını düzenle.'
    : 'Yeni bir gelir veya gider kaydı oluştur.';

  submitButtonText: string = this.isEditMode ? 'Değişiklikleri Kaydet' : 'İşlemi Kaydet';

  formSectionTitle: string = this.isEditMode ? 'Mevcut İşlem Bilgileri' : 'Yeni İşlem Bilgileri';

  readonly transactionForm = new FormGroup(
    {
      description: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required, whitespaceValidator],
      }),

      amount: new FormControl<number | null>(null, {
        validators: [Validators.required, positiveAmountValidator],
      }),

      type: new FormControl<TransactionType>('expense', {
        nonNullable: true,
        validators: [Validators.required, transactionTypeValidator],
      }),

      category: new FormControl<TransactionCategory | ''>('', {
        nonNullable: true,
        validators: [Validators.required],
      }),

      date: new FormControl<string>('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(DATE_PATTERN), validDateValidator],
      }),
    },
    {
      validators: [categoryCompatibilityValidator],
    },
  );

  readonly availableCategories = signal<readonly TransactionCategory[]>(EXPENSE_CATEGORIES);
  readonly submitError = signal<string | null>(null);
  readonly loadError = signal<TransactionLoadError | null>(null);

  private readonly validationModal = viewChild<Modal>('validationModal');

  constructor() {
    this.transactionForm.controls.type.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((type: TransactionType) => {
        const categories: readonly TransactionCategory[] =
          type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

        this.availableCategories.set(categories);

        const currentCategory: TransactionCategory | '' =
          this.transactionForm.controls.category.value;

        const isValidCategory: boolean = categories.some((allowedCategory) => {
          return allowedCategory === currentCategory;
        });

        if (currentCategory !== '' && !isValidCategory) {
          this.transactionForm.controls.category.setValue('');
        }
      });

    this.existingTransaction = this.loadExistingTransaction();
    this.loadError.set(this.detectLoadError());

    if (this.loadError() === null && this.existingTransaction !== undefined) {
      this.populateForm(this.existingTransaction);
    }
  }

  get controls() {
    return this.transactionForm.controls;
  }

  readonly shouldShowError = shouldShowError;

  async onSubmit(): Promise<void> {
    if (this.loadError() !== null) return;
    this.submitError.set(null);

    if (this.transactionForm.invalid) {
      this.transactionForm.markAllAsTouched();
      this.validationModal()?.open();
      return;
    }

    const transactionInput: TransactionInput | null = this.buildTransactionInput();
    if (transactionInput === null) return;

    try {
      if (this.isEditMode) {
        if (this.parsedTransactionId === null) {
          this.submitError.set("Geçersiz işlem ID'si.");
          return;
        }

        const updatedTransaction: Transaction | undefined =
          this.transactionService.updateTransaction(this.parsedTransactionId, transactionInput);

        if (updatedTransaction === undefined) {
          this.submitError.set('Güncellenecek işlem bulunamadı.');
          return;
        }
      } else {
        this.transactionService.addTransaction(transactionInput);
      }
    } catch (error: unknown) {
      const errorMessage: string = this.isEditMode
        ? 'İşlem güncellenirken hata oluştu.'
        : 'İşlem oluşturulurken hata oluştu.';
      console.error(errorMessage, error);

      this.submitError.set(error instanceof Error ? error.message : errorMessage);
      return;
    }

    this.toastService.success(
      this.isEditMode
        ? 'İşlem kaydınız başarıyla güncellendi.'
        : 'Yeni işlem kaydınız oluşturuldu.',
    );

    try {
      const navigationSucceeded: boolean = await this.router.navigate(['/transactions']);
      if (!navigationSucceeded) console.warn('İşlem kaydedildi ancak yönlendirme tamamlanamadı.');
    } catch (error: unknown) {
      console.error('İşlem kaydedildi ancak yönlendirme sırasında hata oluştu.', error);
    }
  }

  async onCancel(): Promise<void> {
    try {
      const navigationSucceeded: boolean = await this.router.navigate(['/transactions']);
      if (!navigationSucceeded) console.warn('İptal işlemi tamamlanamadı.');
    } catch (error: unknown) {
      console.error('İptal işlemi sırasında yönlendirme hatası oluştu.', error);
    }
  }

  private loadExistingTransaction(): Transaction | undefined {
    if (!this.isEditMode) return undefined;

    if (this.parsedTransactionId === null) return undefined;

    return this.transactionService.getById(this.parsedTransactionId);
  }

  private populateForm(transaction: Transaction): void {
    this.transactionForm.controls.type.setValue(transaction.type);

    this.transactionForm.patchValue({
      description: transaction.description,
      amount: transaction.amount,
      category: transaction.category,
      date: transaction.date,
    });
  }

  private detectLoadError(): TransactionLoadError | null {
    if (!this.isEditMode) return null;
    if (this.parsedTransactionId === null) return 'invalid-id';
    if (this.existingTransaction === undefined) return 'not-found';
    return null;
  }

  private buildTransactionInput(): TransactionInput | null {
    const formData = this.transactionForm.getRawValue();

    if (formData.amount === null) return null;
    if (formData.category === '') return null;

    if (formData.type === 'income' && isIncomeCategory(formData.category)) {
      return {
        description: formData.description,
        amount: formData.amount,
        date: formData.date,
        type: 'income',
        category: formData.category,
      };
    }
    if (formData.type === 'expense' && isExpenseCategory(formData.category)) {
      return {
        description: formData.description,
        amount: formData.amount,
        date: formData.date,
        type: 'expense',
        category: formData.category,
      };
    }
    return null;
  }
}
