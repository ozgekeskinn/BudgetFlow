import { Service, inject, signal, computed } from '@angular/core';

import { StorageService } from './storage-service';
import { STORAGE_KEYS } from '../constants/storage-keys';
import { isRecord } from '../utils/storage.utils';

import type { AppUser } from '../models/app-user.model';
import type { AuthUser, AuthSession, RegisterInput, LoginInput } from '../models/auth.model';

import mockUsers from '../data/mock-users.json';

@Service()
export class AuthService {
  private readonly storageService = inject(StorageService);
  private readonly users: AppUser[] = mockUsers;

  private readonly sessionState = signal<AuthSession | null>(this.loadInitialSession());

  readonly session = this.sessionState.asReadonly();

  readonly currentUser = computed<AuthUser | null>(() => {
    const session = this.sessionState();
    if (!session) return null;
    const user = this.users.find((user) => user.id === session.userId);
    return user ? { name: user.name } : null;
  });

  readonly currentUserId = computed<string | null>(() => {
    if (!this.currentUser()) return null;
    return this.sessionState()?.userId ?? null;
  });

  readonly isAuthenticated = computed<boolean>(() => this.currentUser() !== null);

  private loadInitialSession(): AuthSession | null {
    try {
      const storedSession = this.storageService.get<unknown>(STORAGE_KEYS.AUTH);

      if (!isRecord(storedSession)) return null;

      if (typeof storedSession['userId'] !== 'string') return null;

      const userId = storedSession['userId'];
      if (!userId.trim()) return null;

      const userExist = this.users.some((user) => user.id === userId);
      if (!userExist) return null;

      return { userId };
    } catch (error: unknown) {
      console.error('Oturum bilgisi okunamadı.', error);
      return null;
    }
  }

  login(input: LoginInput): void {
    const email = input.email.trim().toLowerCase();
    const user = this.users.find((user) => user.email === email);

    if (!user || user.password !== input.password) throw new Error('E-posta veya şifre hatalı.');

    const session: AuthSession = {
      userId: user.id,
    };

    this.storageService.set(STORAGE_KEYS.AUTH, session);
    this.sessionState.set(session);
  }

  logout(): void {
    this.storageService.remove(STORAGE_KEYS.AUTH);
    this.sessionState.set(null);
  }
}
