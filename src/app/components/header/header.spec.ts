import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Header } from './header';
import { AuthService } from '../../services/auth-service';
import { StorageService } from '../../services/storage-service';
import { ToastService } from '../../services/toast-service';
import { STORAGE_KEYS } from '../../constants/storage-keys';

describe('Header - reactive user, mobile menu and logout', () => {
  let fixture: ComponentFixture<Header>;
  let component: Header;
  let auth: AuthService;
  let router: Router;
  let toast: ToastService;

  beforeEach(async () => {
    localStorage.removeItem(STORAGE_KEYS.AUTH);
    await TestBed.configureTestingModule({
      imports: [Header],
      providers: [provideRouter([])],
    }).compileComponents();
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    toast = TestBed.inject(ToastService);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(toast, 'show').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    fixture = TestBed.createComponent(Header);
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

  it('creates and renders the application brand', () => {
    expect(component).toBeTruthy();
    expect(element('.header__title').textContent?.trim()).toBe('BudgetFlow');
  });

  it('uses the guest fallback in an isolated header without a session', () => {
    expect(component.userName()).toBe('Misafir');
    expect(component.userInitial()).toBe('M');
  });

  it('updates the user name and avatar reactively after login', () => {
    auth.login('özge');
    fixture.detectChanges();
    expect(component.userName()).toBe('özge');
    expect(component.userInitial()).toBe('Ö');
    expect(element('.header__welcome strong').textContent?.trim()).toBe('özge');
    expect(element('.header__avatar').textContent?.trim()).toBe('Ö');
  });

  it('updates the display when the session changes again', () => {
    auth.login('Özge');
    auth.login('Deniz');
    fixture.detectChanges();
    expect(element('.header__welcome strong').textContent?.trim()).toBe('Deniz');
    expect(element('.header__avatar').textContent?.trim()).toBe('D');
  });

  it('returns to guest fallback when the session is removed', () => {
    auth.login('Özge');
    auth.logout();
    fixture.detectChanges();
    expect(component.userName()).toBe('Misafir');
    expect(component.userInitial()).toBe('M');
  });

  it('renders an accessible logout button', () => {
    const button = element<HTMLButtonElement>('button.header__logout');
    expect(button.type).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Çıkış yap');
    expect(button.textContent).toContain('Çıkış Yap');
  });

  it('triggers logout through the template button', () => {
    const logout = vi.spyOn(component, 'onLogout').mockResolvedValue(undefined);
    element<HTMLButtonElement>('button.header__logout').click();
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('clears the demo session before navigating to login', async () => {
    auth.login('Özge');
    vi.mocked(router.navigate).mockImplementation(async () => {
      expect(auth.currentUser()).toBeNull();
      expect(auth.isAuthenticated()).toBe(false);
      expect(localStorage.getItem(STORAGE_KEYS.AUTH)).toBeNull();
      return true;
    });
    await component.onLogout();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
    expect(toast.show).not.toHaveBeenCalled();
  });

  it('shows a toast on a failed storage removal and preserves the session', async () => {
    auth.login('Özge');
    vi.spyOn(TestBed.inject(StorageService), 'remove').mockImplementation(() => { throw new Error('Delete denied'); });
    await component.onLogout();
    expect(auth.isAuthenticated()).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(toast.show).toHaveBeenCalledWith('error', 'İşlem Hatası', 'Çıkış işlemi tamamlanamadı. Lütfen tekrar deneyin.');
  });

  it('shows the navigation error toast if navigate resolves false', async () => {
    auth.login('Özge');
    vi.mocked(router.navigate).mockResolvedValue(false);
    await component.onLogout();
    expect(auth.isAuthenticated()).toBe(false);
    expect(toast.show).toHaveBeenCalledWith('error', 'Yönlendirme Hatası', 'Login sayfasına yönlendirme yapılamadı.');
  });

  it('handles a rejected navigation promise', async () => {
    auth.login('Özge');
    vi.mocked(router.navigate).mockRejectedValue(new Error('Navigation rejected'));
    await component.onLogout();
    expect(auth.isAuthenticated()).toBe(false);
    expect(toast.show).toHaveBeenCalledWith('error', 'İşlem Hatası', 'Çıkış işlemi tamamlanamadı. Lütfen tekrar deneyin.');
  });

  it('emits the existing menu toggle output on click', () => {
    const emit = vi.spyOn(component.menuToggleRequested, 'emit');
    element<HTMLButtonElement>('.header__menu-toggle').click();
    expect(emit).toHaveBeenCalledTimes(1);
  });

  it('updates the menu button accessibility state with the input', () => {
    const menu = element('.header__menu-toggle');
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(menu.getAttribute('aria-label')).toBe('Menüyü aç');
    fixture.componentRef.setInput('isMenuOpen', true);
    fixture.detectChanges();
    expect(menu.getAttribute('aria-expanded')).toBe('true');
    expect(menu.getAttribute('aria-label')).toBe('Menüyü kapat');
  });

  it('keeps the focus restoration method working', () => {
    const menu = element<HTMLButtonElement>('.header__menu-toggle');
    const focus = vi.spyOn(menu, 'focus');
    component.focusMenuToggle();
    expect(focus).toHaveBeenCalledTimes(1);
  });
});
