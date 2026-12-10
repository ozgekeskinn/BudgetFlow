import { Component, inject, signal } from '@angular/core';
import { GoalService } from '../../services/goal-service';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastService } from '../../services/toast-service';

import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  positiveAmountValidator,
  whitespaceValidator,
} from '../../validators/transaction.validators';
import { parsePositiveIntegerId } from '../../utils/id.utils';
import { Goal, GoalInput } from '../../models/goal.model';

import {
  LucideTarget,
  LucidePiggyBank,
  LucideCirclePlus,
  LucideCheck,
  LucideCircleAlert,
  LucideArrowLeft,
} from '@lucide/angular';

@Component({
  imports: [
    ReactiveFormsModule,
    LucideTarget,
    LucidePiggyBank,
    LucideCirclePlus,
    LucideCheck,
    LucideCircleAlert,
    LucideArrowLeft,
  ],
  selector: 'app-goal-form',
  styleUrl: './goal-form.css',
  templateUrl: './goal-form.html',
})
export class GoalForm {
  private readonly goalService = inject(GoalService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  readonly goalId: string | null = this.route.snapshot.paramMap.get('id');
  readonly parsedGoalId: number | null = parsePositiveIntegerId(this.goalId);

  readonly isEditMode: boolean = this.goalId !== null;
  existingGoal: Goal | undefined;

  pageTitle: string = this.isEditMode ? 'Finansal Hedefi Düzenle' : 'Yeni Finansal Hedef';

  pageDescription: string = this.isEditMode
    ? 'Mevcut hedef bilgilerini güncelle.'
    : 'Birikim yapmak istediğin hedefi oluştur.';

  submitButtonText: string = this.isEditMode ? 'Değişiklikleri Kaydet' : 'Hedef Oluştur';

  formSectionTitle: string = this.isEditMode ? 'Hedef Bilgilerini Düzenle' : 'Hedef Bilgileri';

  readonly goalForm = new FormGroup({
    name: new FormControl<string>('', {
      nonNullable: true,
      validators: [Validators.required, whitespaceValidator],
    }),
    targetAmount: new FormControl<number | null>(null, {
      validators: [Validators.required, positiveAmountValidator],
    }),
  });

  readonly loadError = signal<'invalid-id' | 'not-found' | null>(null);
  readonly submitError = signal<string | null>(null);

  constructor() {
    this.existingGoal = this.loadExistingGoal();
    this.loadError.set(this.detectLoadError());

    if (this.loadError() === null && this.existingGoal !== undefined)
      this.populateForm(this.existingGoal);
  }

  private loadExistingGoal(): Goal | undefined {
    if (!this.isEditMode) return undefined;
    if (this.parsedGoalId === null) return undefined;

    return this.goalService.getById(this.parsedGoalId);
  }

  private detectLoadError(): 'invalid-id' | 'not-found' | null {
    if (!this.isEditMode) return null;
    if (this.parsedGoalId === null) return 'invalid-id';
    if (this.existingGoal === undefined) return 'not-found';
    return null;
  }

  private populateForm(goal: Goal): void {
    this.goalForm.patchValue({
      name: goal.name,
      targetAmount: goal.targetAmount,
    });
  }

  shouldShowError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || control.dirty);
  }

  private buildGoalInput(): GoalInput {
    const formValue = this.goalForm.getRawValue();
    if (formValue.targetAmount === null) throw new Error('Hedef tutarı boş bırakılamaz.');
    return {
      name: formValue.name,
      targetAmount: formValue.targetAmount,
    };
  }

  onSubmit(): void {
    if (this.loadError() !== null) return;
    this.submitError.set(null);

    if (this.goalForm.invalid) {
      this.goalForm.markAllAsTouched();
      this.toastService.show(
        'warning',
        'Geçersiz form',
        'Lütfen zorunlu alanları doğru şekilde doldurunuz.',
      );
      return;
    }

    try {
      const goalInput: GoalInput = this.buildGoalInput();
      if (this.isEditMode) {
        if (this.parsedGoalId === null) throw new Error('Geçersiz hedef ID değeri.');

        const updatedGoal = this.goalService.updateGoal(this.parsedGoalId, goalInput);
        if (updatedGoal === undefined) throw new Error('Güncellenecek hedef bulunamadı.');

        this.toastService.show('success', 'Güncelleme başarılı', 'Hedef başarıyla güncellendi.');
      } else {
        this.goalService.addGoal(goalInput);
        this.toastService.show('success', 'Ekleme başarılı', 'Hedef başarıyla oluşturuldu.');
      }
      void this.router.navigate(['/goals']);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Hedef kaydedilirken beklenmeyen bir hata oluştu.';
      this.submitError.set(message);
    }
  }

  onCancel(): void {
    void this.router.navigate(['/goals']);
  }
}
