import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';

import { Router } from '@angular/router';
import { AuthService } from '../../services/auth-service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  appName: string = 'BudgetFlow';
  pageTitle: string = 'Hoş Geldin';
  pageDescription: string = 'Finansal geleceğini kontrol altına al.';

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly loginForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  readonly submitError = signal<string | null>(null);

  async onSubmit(): Promise<void> {
    this.submitError.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const input = this.loginForm.getRawValue();

    try {
      this.authService.login(input);
      const navigated = await this.router.navigate(['/dashboard']);
      if (!navigated) throw new Error('Dashboard sayfasına yönlendirme yapılamadı.');
    } catch (error: unknown) {
      this.submitError.set(
        error instanceof Error ? error.message : 'Giriş işlemi sırasında bir hata oluştu.',
      );
    }
  }
}
