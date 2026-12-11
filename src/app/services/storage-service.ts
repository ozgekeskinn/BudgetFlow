import { Service } from '@angular/core';

@Service()
export class StorageService {
  get<T>(key: string): T | null {
    const storedValue = localStorage.getItem(key);
    if (storedValue === null) return null;
    try {
      return JSON.parse(storedValue) as T;
    } catch {
      return null;
    }
  }

  set<T>(key: string, value: T): void {
    const serializedValue = JSON.stringify(value);

    if (serializedValue === undefined) {
      throw new Error('Veri JSON formatına dönüştürülemedi.');
    }

    localStorage.setItem(key, serializedValue);
  }

  remove(key: string): void {
    localStorage.removeItem(key);
  }

  has(key: string): boolean {
    return localStorage.getItem(key) !== null;
  }
}
