import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Settings } from './settings';
import { SettingsService } from '../../services/settings-service';
import { STORAGE_KEYS } from '../../constants/storage-keys';
import type { Theme } from '../../models/settings.model';

describe('Settings - reactive theme selection', () => {
  let fixture: ComponentFixture<Settings>;
  let component: Settings;
  let service: SettingsService;
  let originalAttribute: string | null;

  beforeEach(async () => {
    originalAttribute = document.documentElement.getAttribute('data-theme');
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    await TestBed.configureTestingModule({ imports: [Settings] }).compileComponents();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    if (originalAttribute === null) document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', originalAttribute);
  });

  function start(theme?: Theme): void {
    if (theme !== undefined) localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({ theme }));
    fixture = TestBed.createComponent(Settings);
    component = fixture.componentInstance;
    service = TestBed.inject(SettingsService);
    render();
  }

  function render(): void {
    TestBed.tick();
    fixture.detectChanges();
  }

  function query<T extends HTMLElement>(selector: string): T {
    const result = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!result) throw new Error(`Element bulunamadı: ${selector}`);
    return result;
  }

  function radio(theme: Theme): HTMLInputElement {
    return query<HTMLInputElement>(`input[type="radio"][value="${theme}"]`);
  }

  function expectSelected(theme: Theme): void {
    const other = theme === 'light' ? 'dark' : 'light';
    expect(radio(theme).checked).toBe(true);
    expect(radio(other).checked).toBe(false);
    expect(radio(theme).closest('.theme-option')?.classList.contains('theme-option--active')).toBe(true);
    expect(radio(other).closest('.theme-option')?.classList.contains('theme-option--active')).toBe(false);
    expect(query('.settings__status strong').textContent?.trim()).toBe(theme === 'dark' ? 'Koyu Tema' : 'Açık Tema');
  }

  it('creates and renders the settings heading', () => {
    start();
    expect(component).toBeTruthy();
    expect(query('.settings__title').textContent?.trim()).toBe('Ayarlar');
  });

  it('provides two radio options in a common labelled group', () => {
    start();
    expect(query('legend').textContent?.trim()).toBe('Uygulama teması');
    expect(radio('light').name).toBe('theme');
    expect(radio('dark').name).toBe('theme');
  });

  it('uses the same readonly signal as the service', () => {
    start();
    expect(component.theme).toBe(service.theme);
  });

  it('selects light by default', () => {
    start();
    expectSelected('light');
  });

  it('selects a persisted dark theme initially', () => {
    start('dark');
    expectSelected('dark');
  });

  it('delegates theme selection to SettingsService', () => {
    start();
    const setTheme = vi.spyOn(service, 'setTheme');
    component.setTheme('dark');
    expect(setTheme).toHaveBeenCalledWith('dark');
    render();
    expectSelected('dark');
  });

  it('switches to dark via the radio control and persists the change', () => {
    start();
    radio('dark').click();
    render();
    expect(service.theme()).toBe('dark');
    expectSelected('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS)!)).toEqual({ theme: 'dark' });
  });

  it('switches back to light via the radio control', () => {
    start('dark');
    radio('light').click();
    render();
    expect(service.theme()).toBe('light');
    expectSelected('light');
  });

  it('reacts to a theme change initiated outside the component', () => {
    start();
    service.toggleTheme();
    render();
    expectSelected('dark');
    service.toggleTheme();
    render();
    expectSelected('light');
  });

  it('provides an accessible live status and persistence notice', () => {
    start();
    expect(query('.settings__status').getAttribute('role')).toBe('status');
    expect(query('.settings__notice').textContent).toContain('Tema tercihin otomatik olarak kaydedilir.');
  });
});
