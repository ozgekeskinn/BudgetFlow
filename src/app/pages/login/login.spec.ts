import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Login } from './login';
import { AuthService } from '../../services/auth-service';
import { StorageService } from '../../services/storage-service';
import { STORAGE_KEYS } from '../../constants/storage-keys';

describe('Login - reactive form and navigation', () => {
  let fixture: ComponentFixture<Login>;
  let component: Login;
  let auth: AuthService;
  let router: Router;
  const message = 'İşlem tamamlanamadı. Lütfen tekrar deneyin.';

  beforeEach(async () => {
    localStorage.removeItem(STORAGE_KEYS.AUTH);
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([])],
    }).compileComponents();
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem(STORAGE_KEYS.AUTH);
  });

  function element<T extends HTMLElement>(selector: string): T {
    const node = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!node) throw new Error(`Element bulunamadı: ${selector}`);
    return node;
  }

  it('creates with an empty non-nullable name and no submit error', () => {
    expect(component).toBeTruthy();
    expect(component.loginForm.getRawValue()).toEqual({ name: '' });
    expect(component.loginForm.invalid).toBe(true);
    expect(component.submitError()).toBeNull();
  });

  it('renders page title, name label, input and submit button', () => {
    expect(element('h1').textContent?.trim()).toBe(component.pageTitle);
    expect(element('label[for="name"]').textContent).toContain('Kullanıcı adı');
    expect(element<HTMLInputElement>('input#name').type).toBe('text');
    expect(element('button[type="submit"]').textContent).toContain('Giriş Yap');
  });

  it('shows no validation error before interaction', () => {
    expect(fixture.nativeElement.querySelector('#name-error')).toBeNull();
  });

  it.each(['', '   ', '\t\n'])('rejects blank form input %j', async (name) => {
    const login = vi.spyOn(auth, 'login');
    component.loginForm.controls.name.setValue(name);
    await component.onSubmit();
    fixture.detectChanges();
    expect(component.loginForm.controls.name.touched).toBe(true);
    expect(component.loginForm.invalid).toBe(true);
    expect(login).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(element('#name-error').textContent).toContain('Kullanıcı adı boş olamaz.');
    expect(element('input#name').getAttribute('aria-invalid')).toBe('true');
    expect(element('input#name').getAttribute('aria-describedby')).toBe('name-error');
  });

  it.each(['Özge', '  Özge  ', 'Özge Keskin'])('accepts non-blank form input %j', (name) => {
    component.loginForm.controls.name.setValue(name);
    expect(component.loginForm.valid).toBe(true);
  });

  it('resets the non-nullable name to an empty string', () => {
    component.loginForm.controls.name.setValue('Özge');
    component.loginForm.reset();
    expect(component.loginForm.controls.name.value).toBe('');
  });

  it('updates the form control when the user types', () => {
    const input = element<HTMLInputElement>('input#name');
    input.value = 'Özge';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(component.loginForm.controls.name.value).toBe('Özge');
  });

  it('submits through the template form event', async () => {
    const submit = vi.spyOn(component, 'onSubmit').mockResolvedValue(undefined);
    element('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it('opens a real demo session before navigating to the dashboard', async () => {
    component.loginForm.controls.name.setValue('  Özge  ');
    vi.mocked(router.navigate).mockImplementation(async () => {
      expect(auth.currentUser()).toEqual({ name: 'Özge' });
      expect(auth.isAuthenticated()).toBe(true);
      return true;
    });
    await component.onSubmit();
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.AUTH)!)).toEqual({ name: 'Özge' });
    expect(component.submitError()).toBeNull();
  });

  it('shows a friendly error when localStorage saving fails', async () => {
    component.loginForm.controls.name.setValue('Özge');
    vi.spyOn(TestBed.inject(StorageService), 'set').mockImplementation(() => { throw new Error('Write denied'); });
    await component.onSubmit();
    fixture.detectChanges();
    expect(component.submitError()).toBe(message);
    expect(auth.isAuthenticated()).toBe(false);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(element('.login-error[role="alert"]').textContent).toContain(message);
    expect(element('.login-error').textContent).not.toContain('Write denied');
  });

  it('reports rejected navigation without deleting the established session', async () => {
    component.loginForm.controls.name.setValue('Özge');
    vi.mocked(router.navigate).mockRejectedValue(new Error('Navigation rejected'));
    await component.onSubmit();
    expect(component.submitError()).toBe(message);
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('reports a false navigation result without losing the established session', async () => {
    component.loginForm.controls.name.setValue('Özge');
    vi.mocked(router.navigate).mockResolvedValue(false);
    await component.onSubmit();
    fixture.detectChanges();
    // Both the generic catch message and a dedicated navigation error are acceptable.
    expect([message, 'Dashboard sayfasına yönlendirme yapılamadı.']).toContain(component.submitError());
    expect(auth.isAuthenticated()).toBe(true);
    expect(element('.login-error[role="alert"]').textContent).toContain(component.submitError()!);
  });

  it('clears a previous submit error before retrying', async () => {
    component.submitError.set(message);
    component.loginForm.controls.name.setValue('Özge');
    await component.onSubmit();
    fixture.detectChanges();
    expect(component.submitError()).toBeNull();
    expect(fixture.nativeElement.querySelector('.login-error')).toBeNull();
  });

  it('removes the invalid input feedback when a touched control becomes valid', () => {
    component.loginForm.controls.name.markAsTouched();
    fixture.detectChanges();
    expect(element('#name-error')).toBeTruthy();
    component.loginForm.controls.name.setValue('Özge');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#name-error')).toBeNull();
    expect(element('input#name').getAttribute('aria-invalid')).toBe('false');
  });
});
