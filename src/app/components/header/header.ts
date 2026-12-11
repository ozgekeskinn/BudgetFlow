import { Component, computed, ElementRef, inject, input, output, viewChild } from '@angular/core';
import { LucideMenu, LucideLogOut } from '@lucide/angular';
import { AuthService } from '../../services/auth-service';

import { Router } from '@angular/router';
import { ToastService } from '../../services/toast-service';

import { SettingsService } from '../../services/settings-service';

@Component({
  imports: [LucideMenu, LucideLogOut],
  selector: 'app-header',
  styleUrl: './header.css',
  templateUrl: './header.html',
})
export class Header {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private readonly settingsService = inject(SettingsService);

  readonly isDarkMode = this.settingsService.isDarkMode;

  readonly userName = computed<string>(() => this.authService.currentUser()?.name ?? 'Misafir');
  readonly userInitial = computed<string>(() => this.userName().charAt(0).toUpperCase());

  appName: string = 'BudgetFlow';
  appDescription: string = '	Kişisel Finans Yönetimi';

  readonly isMenuOpen = input(false);
  readonly menuToggleRequested = output<void>();

  private readonly menuToggle = viewChild.required<ElementRef<HTMLButtonElement>>('menuToggle');

  onToggleMenu(): void {
    this.menuToggleRequested.emit();
  }

  focusMenuToggle(): void {
    this.menuToggle().nativeElement.focus();
  }

  async onLogout(): Promise<void> {
    try {
      this.authService.logout();
      const navigated = await this.router.navigate(['/login']);

      if (!navigated)
        this.toastService.show(
          'error',
          'Yönlendirme Hatası',
          'Login sayfasına yönlendirme yapılamadı.',
        );
    } catch (error: unknown) {
      console.error('Çıkış işlemi sırasında hata oluştu.', error);
      this.toastService.show(
        'error',
        'İşlem Hatası',
        'Çıkış işlemi tamamlanamadı. Lütfen tekrar deneyin.',
      );
    }
  }

  onToggleTheme(): void {
    this.settingsService.toggleTheme();
  }
}
