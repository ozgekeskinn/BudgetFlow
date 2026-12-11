import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from './auth-service';
import { StorageService } from './storage-service';
import { STORAGE_KEYS } from '../constants/storage-keys';

describe('AuthService - demo authentication and persistence', () => {
  const key = STORAGE_KEYS.AUTH;

  beforeEach(() => {
    localStorage.removeItem(key);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem(key);
  });

  it('starts without an authenticated user when no session exists', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.currentUser()).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('restores a valid persisted user on service creation', () => {
    localStorage.setItem(key, JSON.stringify({ name: 'Özge' }));
    const auth = TestBed.inject(AuthService);
    expect(auth.currentUser()).toEqual({ name: 'Özge' });
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('normalizes a persisted name and ignores unrelated properties', () => {
    localStorage.setItem(key, JSON.stringify({ name: '  Özge  ', extra: true }));
    expect(TestBed.inject(AuthService).currentUser()).toEqual({ name: 'Özge' });
  });

  it.each([
    ['malformed JSON', '{'], ['null', 'null'], ['array', '[]'],
    ['string', '"Özge"'], ['number', '42'], ['boolean', 'true'],
    ['missing name', '{}'], ['null name', '{"name":null}'],
    ['numeric name', '{"name":123}'], ['array name', '{"name":[]}'],
    ['empty name', '{"name":""}'], ['whitespace name', '{"name":"   "}'],
  ])('rejects invalid stored session: %s', (_label, raw) => {
    localStorage.setItem(key, raw);
    const auth = TestBed.inject(AuthService);
    expect(auth.currentUser()).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('handles a storage read exception without authenticating', () => {
    const storage = TestBed.inject(StorageService);
    vi.spyOn(storage, 'get').mockImplementation(() => { throw new Error('Read denied'); });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const auth = TestBed.inject(AuthService);
    expect(auth.currentUser()).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
    expect(log).toHaveBeenCalled();
  });

  it('logs in and persists the normalized name under the AUTH key', () => {
    const auth = TestBed.inject(AuthService);
    auth.login('  Özge  ');
    expect(auth.currentUser()).toEqual({ name: 'Özge' });
    expect(auth.isAuthenticated()).toBe(true);
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ name: 'Özge' });
  });

  it.each(['', '   ', '\t\n'])('rejects blank login %j', (name) => {
    const auth = TestBed.inject(AuthService);
    expect(() => auth.login(name)).toThrow('Kullanıcı adı boş olamaz.');
    expect(auth.currentUser()).toBeNull();
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('keeps the existing session on invalid login', () => {
    const auth = TestBed.inject(AuthService);
    auth.login('Özge');
    expect(() => auth.login('  ')).toThrow();
    expect(auth.currentUser()).toEqual({ name: 'Özge' });
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ name: 'Özge' });
  });

  it('replaces an existing demo session on a valid new login', () => {
    const auth = TestBed.inject(AuthService);
    auth.login('Özge');
    auth.login('Deniz');
    expect(auth.currentUser()).toEqual({ name: 'Deniz' });
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ name: 'Deniz' });
  });

  it('does not update state if saving a session fails', () => {
    const auth = TestBed.inject(AuthService);
    const storage = TestBed.inject(StorageService);
    vi.spyOn(storage, 'set').mockImplementation(() => { throw new Error('Quota exceeded'); });
    expect(() => auth.login('Özge')).toThrow('Quota exceeded');
    expect(auth.currentUser()).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('preserves a previous session when saving a replacement fails', () => {
    const auth = TestBed.inject(AuthService);
    auth.login('Özge');
    vi.spyOn(TestBed.inject(StorageService), 'set').mockImplementation(() => { throw new Error('Write denied'); });
    expect(() => auth.login('Deniz')).toThrow();
    expect(auth.currentUser()).toEqual({ name: 'Özge' });
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ name: 'Özge' });
  });

  it('clears the session and derived authentication state on logout', () => {
    const auth = TestBed.inject(AuthService);
    auth.login('Özge');
    auth.logout();
    expect(auth.currentUser()).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('removes only the authentication key on logout', () => {
    const storage = TestBed.inject(StorageService);
    const remove = vi.spyOn(storage, 'remove');
    const auth = TestBed.inject(AuthService);
    auth.login('Özge');
    auth.logout();
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith(key);
  });

  it('allows logout even when no session exists', () => {
    const auth = TestBed.inject(AuthService);
    expect(() => auth.logout()).not.toThrow();
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('preserves the current session when removal fails', () => {
    const auth = TestBed.inject(AuthService);
    auth.login('Özge');
    vi.spyOn(TestBed.inject(StorageService), 'remove').mockImplementation(() => { throw new Error('Delete denied'); });
    expect(() => auth.logout()).toThrow('Delete denied');
    expect(auth.currentUser()).toEqual({ name: 'Özge' });
    expect(auth.isAuthenticated()).toBe(true);
    expect(localStorage.getItem(key)).not.toBeNull();
  });

  it('restores login after a fresh service instance and does not restore after logout', () => {
    const first = TestBed.inject(AuthService);
    first.login('Özge');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const second = TestBed.inject(AuthService);
    expect(second.currentUser()).toEqual({ name: 'Özge' });
    second.logout();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(AuthService).currentUser()).toBeNull();
  });
});
