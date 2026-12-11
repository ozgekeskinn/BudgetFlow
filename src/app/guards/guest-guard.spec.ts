import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { guestGuard } from './guest-guard';
import { AuthService } from '../services/auth-service';
import { STORAGE_KEYS } from '../constants/storage-keys';

describe('guestGuard - functional route access', () => {
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEYS.AUTH);
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => localStorage.removeItem(STORAGE_KEYS.AUTH));

  function runGuard() {
    const state = router.routerState.snapshot;
    return TestBed.runInInjectionContext(() => guestGuard(state.root, state));
  }

  it('allows the appropriate authentication state', () => {
    // Guest session is initially empty.
    expect(runGuard()).toBe(true);
  });

  it('returns a UrlTree to /dashboard for the disallowed state', () => {
    auth.login('Özge');
    const result = runGuard();
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/dashboard');
  });

  it('reads current state on every invocation', () => {
    expect(runGuard()).toBe(true);
    auth.login('Özge');
    expect(runGuard() instanceof UrlTree).toBe(true);
    auth.logout();
    expect(runGuard()).toBe(true);
  });
});
