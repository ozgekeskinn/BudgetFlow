import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EXPENSE_CATEGORIES, ExpenseCategory } from '../../models/transaction.model';
import { getCurrentMonth } from '../../utils/date.utils';
import { positiveAmountValidator } from '../../validators/common.validators';
import { BudgetService } from '../../services/budget-service';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from '../../services/toast-service';
import { parsePositiveIntegerId } from '../../utils/id.utils';
import { Budget, BudgetInput } from '../../models/budget.model';
import { isExpenseCategory } from '../../utils/transaction.utils';

import { CategoryPipe } from '../../pipes/category-pipe';
import { MONTH_PATTERN } from '../../constants/validation';

import { shouldShowError } from '../../utils/form.utils';

export type BudgetLoadError = 'invalid-id' | 'not-found';

@Component({
  imports: [ReactiveFormsModule, CategoryPipe],
  selector: 'app-budget-form',
  styleUrl: './budget-form.css',
  templateUrl: './budget-form.html',
})
export class BudgetForm {
  private readonly budgetService = inject(BudgetService);
  private readonly route = inject(ActivatedRoute); // URL parametreleri
  private readonly router = inject(Router); // Sayfa yönlendirme
  private readonly toastService = inject(ToastService);

  readonly budgetForm = new FormGroup({
    category: new FormControl<ExpenseCategory | ''>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    month: new FormControl<string>(getCurrentMonth(), {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(MONTH_PATTERN)],
    }),
    limit: new FormControl<number | null>(null, {
      validators: [Validators.required, positiveAmountValidator],
    }),
  });

  budgetId: string | null = this.route.snapshot.paramMap.get('id');
  parsedBudgetId: number | null = parsePositiveIntegerId(this.budgetId);

  isEditMode: boolean = this.budgetId !== null;
  existingBudget: Budget | undefined;
  availableCategories: readonly ExpenseCategory[] = EXPENSE_CATEGORIES;

  pageTitle: string = this.isEditMode ? 'Bütçe Düzenle' : 'Bütçe Ekle';
  pageDescription: string = this.isEditMode
    ? 'Mevcut bütçe bilgilerini düzenle.'
    : 'Yeni bir aylık bütçe oluştur.';
  submitButtonText: string = this.isEditMode ? 'Değişiklikleri Kaydet' : 'Bütçeyi Kaydet';
  formSectionTitle: string = this.isEditMode ? 'Mevcut Bütçe Bilgileri' : 'Yeni Bütçe Bilgileri';

  readonly loadError = signal<BudgetLoadError | null>(null);
  readonly submitError = signal<string | null>(null);

  private loadExistingBudget(): Budget | undefined {
    if (!this.isEditMode) return undefined;
    if (this.parsedBudgetId === null) return undefined;
    return this.budgetService.getById(this.parsedBudgetId);
  }

  private populateForm(budget: Budget): void {
    this.budgetForm.patchValue({
      category: budget.category,
      month: budget.month,
      limit: budget.limit,
    });
  }

  private detectLoadError(): BudgetLoadError | null {
    if (!this.isEditMode) return null;
    if (this.parsedBudgetId === null) return 'invalid-id';
    if (this.existingBudget === undefined) return 'not-found';
    return null;
  }

  constructor() {
    this.existingBudget = this.loadExistingBudget();
    this.loadError.set(this.detectLoadError());
    if (this.loadError() === null && this.existingBudget !== undefined)
      this.populateForm(this.existingBudget);
  }

  readonly shouldShowError = shouldShowError;

  private buildBudgetInput(): BudgetInput {
    const formData = this.budgetForm.getRawValue();

    if (!isExpenseCategory(formData.category)) throw new Error('Geçersiz gider kategorisi.');

    if (formData.limit === null) throw new Error('Bütçe limiti boş bırakılamaz.');

    return {
      category: formData.category,
      month: formData.month,
      limit: formData.limit,
    };
  }

  onSubmit(): void {
    if (this.loadError()) return;
    this.submitError.set(null);

    if (this.budgetForm.invalid) {
      this.budgetForm.markAllAsTouched();
      this.toastService.show(
        'warning',
        'Geçersiz form',
        'Lütfen zorunlu alanları doğru şekilde doldurunuz.',
      );
      return;
    }

    try {
      const budgetInput: BudgetInput = this.buildBudgetInput();

      if (this.isEditMode) {
        if (this.parsedBudgetId === null) {
          throw new Error('Geçersiz bütçe ID değeri.');
        }

        const updatedBudget = this.budgetService.updateBudget(this.parsedBudgetId, budgetInput);

        if (updatedBudget === undefined) {
          throw new Error('Güncellenecek bütçe bulunamadı.');
        }

        this.toastService.success('Bütçe başarıyla güncellendi.');
      } else {
        this.budgetService.addBudget(budgetInput);
        this.toastService.success('Bütçe başarıyla oluşturuldu.');
      }
      void this.router.navigate(['/budgets']);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Bütçe kaydedilirken beklenmeyen bir hata oluştu.';

      this.submitError.set(message);
    }
  }

  onCancel(): void {
    void this.router.navigate(['/budgets']);
  }
}
