import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StorageService } from './storage-service';

// Use a dedicated key: do not clear unrelated browser storage.
describe('StorageService', () => {
  const key = 'budget-flow.test.storage';
  let service: StorageService;

  beforeEach(() => {
    localStorage.removeItem(key);
    TestBed.configureTestingModule({});
    service = TestBed.inject(StorageService);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
    localStorage.removeItem(key);
  });

  it('should be created', () => expect(service).toBeTruthy());
  it('returns null for a missing key', () => expect(service.get(key)).toBeNull());
  it('reports a missing key as absent', () => expect(service.has(key)).toBe(false));

  it.each([0, false, '', 'Türkçe', null, [], { id: 1, items: [1, 2] }].map(value => ({ value })))(
    'round-trips a JSON value: %j', ({ value }) => {
      service.set(key, value);
      expect(service.get(key)).toEqual(value);
      expect(service.has(key)).toBe(true);
      expect(localStorage.getItem(key)).toBe(JSON.stringify(value));
    },
  );

  it('overwrites an existing value', () => {
    service.set(key, { amount: 1 });
    service.set(key, { amount: 2 });
    expect(service.get(key)).toEqual({ amount: 2 });
  });

  it('removes an existing key', () => {
    service.set(key, 1);
    service.remove(key);
    expect(service.has(key)).toBe(false);
    expect(service.get(key)).toBeNull();
  });

  it('can remove a missing key', () => expect(() => service.remove(key)).not.toThrow());

  it('returns null for malformed JSON without destroying the raw value', () => {
    localStorage.setItem(key, '{broken');
    expect(service.get(key)).toBeNull();
    expect(service.has(key)).toBe(true);
    expect(localStorage.getItem(key)).toBe('{broken');
  });

  it('rejects undefined serialization without overwriting existing data', () => {
    service.set(key, 123);
    expect(() => service.set(key, undefined)).toThrow('Veri JSON formatına dönüştürülemedi.');
    expect(service.get(key)).toBe(123);
  });

  it('propagates circular serialization errors', () => {
    const value: { self?: unknown } = {};
    value.self = value;
    expect(() => service.set(key, value)).toThrow();
    expect(service.has(key)).toBe(false);
  });

  it('propagates storage read errors', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Read denied'); });
    expect(() => service.get(key)).toThrow('Read denied');
  });

  it('propagates storage write errors', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Write denied'); });
    expect(() => service.set(key, 1)).toThrow('Write denied');
  });

  it('propagates storage removal errors', () => {
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => { throw new Error('Remove denied'); });
    expect(() => service.remove(key)).toThrow('Remove denied');
  });
});
