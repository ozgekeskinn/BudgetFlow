import { Service, inject, signal, computed } from '@angular/core';

import { StorageService } from './storage-service';
import { STORAGE_KEYS } from '../constants/storage-keys';
import type { AuthUser } from '../models/auth.model';
import { isRecord } from '../utils/storage.utils';

@Service()
export class AuthService {
  private readonly storageService = inject(StorageService);

  private readonly currentUserState = signal<AuthUser | null>(this.loadInitialUser());

  readonly currentUser = this.currentUserState.asReadonly();

  readonly isAuthenticated = computed<boolean>(() => this.currentUserState() !== null);

  private loadInitialUser(): AuthUser | null {
    try {
      const storedUser = this.storageService.get<unknown>(STORAGE_KEYS.AUTH);
      if (!isRecord(storedUser)) return null;

      if (typeof storedUser['name'] !== 'string') return null;
      if (storedUser['name'].trim().length === 0) return null;

      return {
        name: storedUser['name'].trim(),
      };
    } catch (error: unknown) {
      console.error('Oturum bilgisi okunamadı.', error);
      return null;
    }
  }

  login(name: string): void {
    const normalizedName = name.trim();
    if (normalizedName === '') {
      throw new Error('Kullanıcı adı boş olamaz.');
    }

    const user: AuthUser = {
      name: normalizedName,
    };

    this.storageService.set(STORAGE_KEYS.AUTH, user);
    this.currentUserState.set(user);
  }

  logout(): void {
    this.storageService.remove(STORAGE_KEYS.AUTH);
    this.currentUserState.set(null);
  }
}
