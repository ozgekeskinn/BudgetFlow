import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsService } from './settings-service';
import { StorageService } from './storage-service';
import { STORAGE_KEYS } from '../constants/storage-keys';
import type { Theme } from '../models/settings.model';

describe('SettingsService - theme state and persistence', () => {
  const key = STORAGE_KEYS.SETTINGS;
  let originalAttribute: string | null;

  beforeEach(() => {
    originalAttribute = document.documentElement.getAttribute('data-theme');
    localStorage.removeItem(key);
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    localStorage.removeItem(key);
    if (originalAttribute === null) document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', originalAttribute);
  });

  function start(raw?: string): SettingsService {
    if (raw !== undefined) localStorage.setItem(key, raw);
    const service = TestBed.inject(SettingsService);
    TestBed.tick();
    return service;
  }

  function expectApplied(theme: Theme): void {
    expect(document.documentElement.getAttribute('data-theme')).toBe(theme);
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ theme });
  }

  it('creates the service', () => {
    expect(start()).toBeTruthy();
  });

  it('defaults to light when the setting is missing', () => {
    const service = start();
    expect(service.theme()).toBe('light');
    expect(service.isDarkMode()).toBe(false);
    expectApplied('light');
  });

  it.each(['light', 'dark'] as const)('restores and applies a stored %s theme', theme => {
    const service = start(JSON.stringify({ theme }));
    expect(service.theme()).toBe(theme);
    expect(service.isDarkMode()).toBe(theme === 'dark');
    expectApplied(theme);
  });

  it.each([
    'invalid json', 'null', '[]', '"dark"', '42', '{}',
    '{"theme":"blue"}', '{"theme":42}', '{"theme":null}', '{"theme":" DARK "}',
  ])('falls back to light and replaces invalid settings: %s', raw => {
    const service = start(raw);
    expect(service.theme()).toBe('light');
    expect(service.isDarkMode()).toBe(false);
    expectApplied('light');
  });

  it('exposes a readonly signal', () => {
    const service = start();
    expect('set' in service.theme).toBe(false);
    expect('update' in service.theme).toBe(false);
  });

  it('updates theme and derived boolean immediately', () => {
    const service = start();
    service.setTheme('dark');
    expect(service.theme()).toBe('dark');
    expect(service.isDarkMode()).toBe(true);
    service.setTheme('light');
    expect(service.theme()).toBe('light');
    expect(service.isDarkMode()).toBe(false);
  });

  it('synchronizes a dark theme with DOM and storage', () => {
    const service = start();
    service.setTheme('dark');
    TestBed.tick();
    expectApplied('dark');
  });

  it('synchronizes the return to light with DOM and storage', () => {
    const service = start('{"theme":"dark"}');
    service.setTheme('light');
    TestBed.tick();
    expectApplied('light');
  });

  it('toggles from light to dark and back to light', () => {
    const service = start();
    service.toggleTheme();
    TestBed.tick();
    expectApplied('dark');
    expect(service.isDarkMode()).toBe(true);
    service.toggleTheme();
    TestBed.tick();
    expectApplied('light');
    expect(service.isDarkMode()).toBe(false);
  });

  it('toggles a restored dark theme to light', () => {
    const service = start('{"theme":"dark"}');
    service.toggleTheme();
    TestBed.tick();
    expect(service.theme()).toBe('light');
    expectApplied('light');
  });

  it.each(['blue', '', null, undefined, 123])('rejects an invalid runtime theme (%s)', invalid => {
    const service = start('{"theme":"dark"}');
    expect(() => service.setTheme(invalid as unknown as Theme)).toThrow('Geçersiz tema seçimi.');
    TestBed.tick();
    expect(service.theme()).toBe('dark');
    expectApplied('dark');
  });

  it('does not persist again when the signal value is unchanged', () => {
    const service = start();
    const save = vi.spyOn(TestBed.inject(StorageService), 'set');
    service.setTheme('light');
    TestBed.tick();
    expect(save).not.toHaveBeenCalled();
  });

  it('persists the final value after consecutive synchronous changes', () => {
    const service = start();
    service.setTheme('dark');
    service.setTheme('light');
    service.setTheme('dark');
    TestBed.tick();
    expectApplied('dark');
  });

  it('falls back to light when reading storage throws', () => {
    const storage = TestBed.inject(StorageService);
    vi.spyOn(storage, 'get').mockImplementation(() => { throw new Error('Read denied'); });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const service = start();
    expect(service.theme()).toBe('light');
    expectApplied('light');
    expect(log).toHaveBeenCalledWith('Tema tercihi okunamadı.', expect.any(Error));
  });

  it('keeps the new theme applied even when persistence fails', () => {
    const service = start();
    const storage = TestBed.inject(StorageService);
    vi.spyOn(storage, 'set').mockImplementation(() => { throw new Error('Write denied'); });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    service.setTheme('dark');
    expect(() => TestBed.tick()).not.toThrow();
    expect(service.isDarkMode()).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(JSON.parse(localStorage.getItem(key)!)).toEqual({ theme: 'light' });
    expect(log).toHaveBeenCalledWith('Tema tercihi kaydedilemedi.', expect.any(Error));
  });

  it('can persist a later theme change after a write failure', () => {
    const service = start();
    const storage = TestBed.inject(StorageService);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const save = vi.spyOn(storage, 'set').mockImplementationOnce(() => { throw new Error('Write denied'); });
    service.setTheme('dark');
    TestBed.tick();
    service.setTheme('light');
    TestBed.tick();
    service.setTheme('dark');
    TestBed.tick();
    expect(save).toHaveBeenCalledTimes(3);
    expectApplied('dark');
  });

  it('restores a preference in a newly created service instance', () => {
    const first = start();
    first.setTheme('dark');
    TestBed.tick();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const second = start();
    expect(second).not.toBe(first);
    expect(second.theme()).toBe('dark');
    expectApplied('dark');
  });
});
