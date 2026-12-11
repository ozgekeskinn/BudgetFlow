import { Service, inject, signal, computed, effect, DOCUMENT } from '@angular/core';

import { StorageService } from './storage-service';
import { STORAGE_KEYS } from '../constants/storage-keys';

import type { Theme, Settings } from '../models/settings.model';
import { isRecord } from '../utils/storage.utils';

@Service()
export class SettingsService {
  private readonly storageService = inject(StorageService);
  private readonly document = inject(DOCUMENT);

  private readonly themeState = signal<Theme>(this.loadInitialTheme());
  readonly theme = this.themeState.asReadonly();

  readonly isDarkMode = computed<boolean>(() => this.themeState() === 'dark');

  constructor() {
    effect(() => {
      const theme = this.themeState();

      this.applyTheme(theme);
      this.saveTheme(theme);
    });
  }

  private loadInitialTheme(): Theme {
    try {
      const storedSettings = this.storageService.get<unknown>(STORAGE_KEYS.SETTINGS);
      if (!isRecord(storedSettings)) return 'light';

      const storedTheme = storedSettings['theme'];
      if (storedTheme === 'light' || storedTheme === 'dark') return storedTheme;

      return 'light';
    } catch (error: unknown) {
      console.error('Tema tercihi okunamadı.', error);
      return 'light';
    }
  }

  setTheme(theme: Theme): void {
    if (theme !== 'dark' && theme !== 'light') {
      throw new Error('Geçersiz tema seçimi.');
    }

    this.themeState.set(theme);
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  private applyTheme(theme: Theme): void {
    this.document.documentElement.setAttribute('data-theme', theme);
  }

  private saveTheme(theme: Theme): void {
    try {
      const settings: Settings = { theme };
      this.storageService.set(STORAGE_KEYS.SETTINGS, settings);
    } catch (error: unknown) {
      console.error('Tema tercihi kaydedilemedi.', error);
    }
  }
}
