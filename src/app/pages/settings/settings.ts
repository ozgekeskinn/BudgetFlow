import { Component, inject } from '@angular/core';
import { SettingsService } from '../../services/settings-service';
import type { Theme } from '../../models/settings.model';

@Component({
  imports: [],
  selector: 'app-settings',
  styleUrl: './settings.css',
  templateUrl: './settings.html',
})
export class Settings {
  private readonly settingsService = inject(SettingsService);
  readonly theme = this.settingsService.theme;

  pageTitle: string = 'Ayarlar';
  pageDescription: string = 'Uygulama ve kullanıcı tercihlerini yönet.';

  setTheme(theme: Theme): void {
    this.settingsService.setTheme(theme);
  }
}
