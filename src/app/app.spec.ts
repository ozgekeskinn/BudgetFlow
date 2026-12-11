import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './app';
import { appConfig } from './app.config';
import { SettingsService } from './services/settings-service';
import { AuthService } from './services/auth-service';
import { Header } from './components/header/header';
import { Login } from './pages/login/login';
import { STORAGE_KEYS } from './constants/storage-keys';

const isolatedKeys = [STORAGE_KEYS.AUTH, STORAGE_KEYS.TRANSACTIONS, STORAGE_KEYS.BUDGETS, STORAGE_KEYS.GOALS, STORAGE_KEYS.SETTINGS];
const protectedUrls = [
  '/dashboard', '/transactions', '/transactions/add', '/transactions/edit/1',
  '/budgets', '/budgets/add', '/budgets/edit/1', '/goals', '/goals/add',
  '/goals/edit/1', '/users', '/settings',
];

describe('App - authentication and real route configuration', () => {
  let fixture: ComponentFixture<App>;
  let router: Router;
  let http: HttpTestingController;
  let originalAttribute: string | null;

  beforeEach(async () => {
    originalAttribute = document.documentElement.getAttribute('data-theme');
    isolatedKeys.forEach(key => localStorage.removeItem(key));
    // Seed before TestBed runs the real app initializer.
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({ theme: 'dark' }));
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [...appConfig.providers, provideHttpClientTesting()],
    }).compileComponents();
    router = TestBed.inject(Router);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    try { http.verify(); } finally {
      TestBed.resetTestingModule();
      isolatedKeys.forEach(key => localStorage.removeItem(key));
      if (originalAttribute === null) document.documentElement.removeAttribute('data-theme');
      else document.documentElement.setAttribute('data-theme', originalAttribute);
    }
  });

  function start(): void {
    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  }

  async function navigate(url: string): Promise<void> {
    await router.navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function query(selector: string): HTMLElement | null {
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
  }

  function expectLogin(): void {
    expect(router.url).toBe('/login');
    expect(query('app-login')).not.toBeNull();
    expect(query('app-header')).toBeNull();
    expect(query('app-sidebar')).toBeNull();
  }

  function expectDashboard(): void {
    expect(router.url).toBe('/dashboard');
    expect(query('app-dashboard')).not.toBeNull();
    expect(query('app-header')).not.toBeNull();
    expect(query('app-sidebar')).not.toBeNull();
    expect(query('app-login')).toBeNull();
  }

  it('creates the app', () => {
    start();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('redirects the root URL to login for a guest', async () => {
    start();
    await navigate('/');
    expectLogin();
  });

  it('renders login directly without the protected layout', async () => {
    start();
    await navigate('/login');
    expectLogin();
  });

  it.each(protectedUrls)('blocks an unauthenticated visit to %s', async (url) => {
    start();
    await navigate(url);
    expectLogin();
    expect(query('app-dashboard')).toBeNull();
    http.expectNone('https://jsonplaceholder.typicode.com/users');
  });

  it('redirects an unknown guest URL through the protected dashboard to login', async () => {
    start();
    await navigate('/unknown-test-route');
    expectLogin();
  });

  it('renders the application name and dynamic header for an authenticated user', async () => {
    TestBed.inject(AuthService).login('Özge');
    start();
    await navigate('/dashboard');
    expectDashboard();
    expect(query('.header__title')?.textContent).toContain('BudgetFlow');
    expect(query('.header__welcome strong')?.textContent?.trim()).toBe('Özge');
  });

  it('restores a persisted session before evaluating the root guard', async () => {
    localStorage.setItem(STORAGE_KEYS.AUTH, JSON.stringify({ name: 'Özge' }));
    start();
    await navigate('/');
    expectDashboard();
    expect(query('.header__avatar')?.textContent?.trim()).toBe('Ö');
  });

  it('redirects an authenticated user away from login', async () => {
    TestBed.inject(AuthService).login('Özge');
    start();
    await navigate('/login');
    expectDashboard();
  });

  it('redirects an unknown authenticated URL to dashboard', async () => {
    TestBed.inject(AuthService).login('Özge');
    start();
    await navigate('/unknown-test-route');
    expectDashboard();
  });

  it('allows navigation between protected children for an authenticated user', async () => {
    TestBed.inject(AuthService).login('Özge');
    start();
    await navigate('/dashboard');
    await navigate('/transactions');
    expect(router.url).toBe('/transactions');
    expect(query('app-transactions')).not.toBeNull();
    expect(query('app-header')).not.toBeNull();
  });

  // Route integration: verify the real lazy configuration AND the rendered component.
  it.each([
    ['/budgets', 'app-budgets', 'Bütçelerim'],
    ['/budgets/add', 'app-budget-form', 'Bütçe Ekle'],
    ['/budgets/edit/1', 'app-budget-form', 'Bütçe Düzenle'],
    ['/goals', 'app-goals', 'Finansal Hedefler'],
    ['/goals/add', 'app-goal-form', 'Yeni Finansal Hedef'],
    ['/goals/edit/1', 'app-goal-form', 'Finansal Hedefi Düzenle'],
    ['/settings', 'app-settings', 'Ayarlar'],
  ] as const)('loads lazy route %s with the correct page', async (url, selector, title) => {
    const configured = router.config.find(r => r.path === '')?.children?.find(r => r.path === url.slice(1).replace(/\/1$/, '/:id'));
    expect(typeof configured?.loadComponent).toBe('function');
    TestBed.inject(AuthService).login('Özge');
    start();
    await navigate(url);
    expect(router.url).toBe(url);
    expect(query(selector)).not.toBeNull();
    expect(query(`${selector} .page__title`)?.textContent?.trim()).toBe(title);
    expect(query('app-header')).not.toBeNull();
  });

  it('loads the lazy API users page and completes its HTTP request', async () => {
    const configured = router.config.find(r => r.path === '')?.children?.find(r => r.path === 'users');
    expect(typeof configured?.loadComponent).toBe('function');
    TestBed.inject(AuthService).login('Özge');
    start();
    await router.navigateByUrl('/users');
    fixture.detectChanges();
    // Flush the pending HTTP request before waiting for fixture stability.
    const request = http.expectOne('https://jsonplaceholder.typicode.com/users');
    expect(request.request.method).toBe('GET');
    request.flush([]);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(router.url).toBe('/users');
    expect(query('app-users .page__title')?.textContent?.trim()).toBe('API Kullanıcıları');
    expect(query('.users-result__count')?.textContent?.trim()).toBe('0 kullanıcı bulundu.');
  });
  it('checks the session again when activating another child under the same layout', async () => {
    const auth = TestBed.inject(AuthService);
    auth.login('Özge');
    start();
    await navigate('/dashboard');
    auth.logout();
    await navigate('/transactions');
    expectLogin();
  });

  it('completes login and logout using the real components, service and router', async () => {
    const financialKeys = [STORAGE_KEYS.TRANSACTIONS, STORAGE_KEYS.BUDGETS, STORAGE_KEYS.GOALS];
    financialKeys.forEach(key => localStorage.setItem(key, '[]'));
    start();
    await navigate('/login');
    const login = fixture.debugElement.query(By.directive(Login)).componentInstance as Login;
    login.loginForm.controls.name.setValue('  Özge  ');
    await login.onSubmit();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expectDashboard();
    expect(query('.header__welcome strong')?.textContent?.trim()).toBe('Özge');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.AUTH)!)).toEqual({ name: 'Özge' });

    const header = fixture.debugElement.query(By.directive(Header)).componentInstance as Header;
    // Snapshot the financial data after the layout has initialized.
    const before = financialKeys.map(key => localStorage.getItem(key));
    expect(before.every(value => value !== null)).toBe(true);
    await header.onLogout();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expectLogin();
    expect(localStorage.getItem(STORAGE_KEYS.AUTH)).toBeNull();
    expect(financialKeys.map(key => localStorage.getItem(key))).toEqual(before);
    await navigate('/dashboard');
    expectLogin();
  });

  it('initializes the persisted theme before a guest opens login', async () => {
    start();
    await navigate('/login');
    expectLogin();
    expect(TestBed.inject(SettingsService).theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('keeps Header and Settings in sync in both directions', async () => {
    TestBed.inject(AuthService).login('Özge');
    start();
    await navigate('/settings');
    const settings = TestBed.inject(SettingsService);
    const toggle = query('.header__theme-toggle') as HTMLButtonElement;
    const light = query('app-settings input[value="light"]') as HTMLInputElement;
    const dark = query('app-settings input[value="dark"]') as HTMLInputElement;
    expect(settings.theme()).toBe('dark');
    expect(dark.checked).toBe(true);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    toggle.click();
    TestBed.tick();
    fixture.detectChanges();
    expect(settings.theme()).toBe('light');
    expect(light.checked).toBe(true);
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    dark.click();
    TestBed.tick();
    fixture.detectChanges();
    expect(settings.theme()).toBe('dark');
    expect(dark.checked).toBe(true);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS)!)).toEqual({ theme: 'dark' });
  });

  it('preserves the selected theme across protected route changes', async () => {
    TestBed.inject(AuthService).login('Özge');
    start();
    await navigate('/settings');
    (query('app-settings input[value="light"]') as HTMLInputElement).click();
    TestBed.tick();
    await navigate('/dashboard');
    expectDashboard();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(query('.header__theme-toggle')?.getAttribute('aria-pressed')).toBe('false');
    await navigate('/settings');
    expect((query('app-settings input[value="light"]') as HTMLInputElement).checked).toBe(true);
  });

  it('preserves the theme during logout and a new login', async () => {
    TestBed.inject(AuthService).login('Özge');
    start();
    await navigate('/dashboard');
    const header = fixture.debugElement.query(By.directive(Header)).componentInstance as Header;
    await header.onLogout();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expectLogin();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS)!)).toEqual({ theme: 'dark' });
    const login = fixture.debugElement.query(By.directive(Login)).componentInstance as Login;
    login.loginForm.controls.name.setValue('Deniz');
    await login.onSubmit();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expectDashboard();
    expect(query('.header__welcome strong')?.textContent?.trim()).toBe('Deniz');
    expect(query('.header__theme-toggle')?.getAttribute('aria-pressed')).toBe('true');
  });
});
