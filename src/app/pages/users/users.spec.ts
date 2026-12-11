import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Users } from './users';
import type { User } from '../../models/user.model';

const API_URL = 'https://jsonplaceholder.typicode.com/users';

function mockUsers(): User[] {
  return [
    {
      id: 1, name: 'Leanne Graham', username: 'Bret', email: 'Sincere@april.biz',
      address: { street: 'Kulas Light', suite: 'Apt. 556', city: 'Gwenborough', zipcode: '92998-3874', geo: { lat: '-37.3159', lng: '81.1496' } },
      phone: '1-770-736-8031 x56442', website: 'hildegard.org',
      company: { name: 'Romaguera-Crona', catchPhrase: 'Example phrase', bs: 'Example business' },
    },
    {
      id: 2, name: 'Ervin Howell', username: 'Antonette', email: 'Shanna@melissa.tv',
      address: { street: 'Victor Plains', suite: 'Suite 879', city: 'Wisokyburgh', zipcode: '90566-7771', geo: { lat: '-43.9509', lng: '-34.4618' } },
      phone: '010-692-6593 x09125', website: 'anastasia.net',
      company: { name: 'Deckow-Crist', catchPhrase: 'Example phrase', bs: 'Example business' },
    },
  ];
}

describe('Users - HTTP, reactive state and template integration', () => {
  let fixture: ComponentFixture<Users>;
  let component: Users;
  let http: HttpTestingController;
  const errorMessage = 'Kullanıcılar yüklenirken bir hata oluştu.';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Users],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Users);
    component = fixture.componentInstance;
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    try { http.verify(); } finally { vi.restoreAllMocks(); }
  });

  function element<T extends HTMLElement = HTMLElement>(selector: string): T {
    const result = (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
    if (!result) throw new Error(`Element bulunamadı: ${selector}`);
    return result;
  }

  function query(selector: string): HTMLElement | null {
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
  }

  function cards(): HTMLElement[] {
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.user-card'));
  }

  function refreshButton(): HTMLButtonElement {
    return element<HTMLButtonElement>('.users-header button');
  }

  function start(): TestRequest {
    fixture.detectChanges();
    return http.expectOne({ method: 'GET', url: API_URL });
  }

  function succeed(req: TestRequest, users = mockUsers()): void {
    req.flush(users);
    fixture.detectChanges();
  }

  function fail(req: TestRequest, status = 500, statusText = 'Internal Server Error'): void {
    req.flush({ message: 'Test error' }, { status, statusText });
    fixture.detectChanges();
  }

  // Pending HTTP isteğinde whenStable beklemiyoruz; önce flush/error ile tamamlıyoruz.
  it('should create and load users on the first change detection', () => {
    expect(component).toBeTruthy();
    const req = start();
    expect(component.isLoading()).toBe(true);
    succeed(req);
  });

  it('should start with empty users and no error', () => {
    expect(component.users()).toEqual([]);
    expect(component.error()).toBeNull();
    succeed(start());
  });

  it('should send only one initial request across repeated change detection', () => {
    const req = start();
    fixture.detectChanges(); fixture.detectChanges();
    http.expectNone(() => true);
    succeed(req);
    fixture.detectChanges();
    http.expectNone(() => true);
  });

  it('should display accessible loading state and hide results until the response', () => {
    const req = start();
    expect(component.isLoading()).toBe(true);
    expect(query('.loading-spinner')).not.toBeNull();
    expect(element('.state-card').getAttribute('role')).toBe('status');
    expect(element('.state-card').textContent).toContain('Kullanıcılar yükleniyor');
    expect(cards()).toHaveLength(0);
    expect(query('.users-result')).toBeNull();
    expect(query('.state-card--error')).toBeNull();
    expect(refreshButton().disabled).toBe(true);
    succeed(req);
  });

  it('should store response data in the signal and clear loading via finalize', () => {
    succeed(start());
    expect(component.users()).toEqual(mockUsers());
    expect(component.error()).toBeNull();
    expect(component.isLoading()).toBe(false);
    expect(query('.loading-spinner')).toBeNull();
    expect(refreshButton().disabled).toBe(false);
  });

  it('should render page headings and the user list heading', () => {
    succeed(start());
    expect(element('.page__title').textContent?.trim()).toBe(component.pageTitle);
    expect(element('.page__description').textContent?.trim()).toBe(component.pageDescription);
    expect(element('.users-result__title').textContent?.trim()).toBe('Kullanıcı Listesi');
  });

  it('should render one card per response user and a dynamic count', () => {
    succeed(start());
    expect(cards()).toHaveLength(2);
    expect(element('.users-result__count').textContent?.trim()).toBe('2 kullanıcı bulundu.');
    expect(cards().map(c => c.querySelector('.user-card__name')?.textContent?.trim())).toEqual(mockUsers().map(u => u.name));
  });

  it('should render the nested address and company and all contact fields', () => {
    succeed(start());
    mockUsers().forEach((user, index) => {
      const card = cards()[index];
      for (const value of [user.email, user.phone, user.address.city, user.company.name, user.website]) {
        expect(card.textContent).toContain(value);
      }
      expect(card.querySelector('.user-card__username')?.textContent?.trim()).toBe(`@${user.username}`);
      expect(card.querySelector('.user-card__id')?.textContent?.trim()).toBe(`#${user.id}`);
      expect(card.querySelector('.user-card__avatar')?.textContent?.trim()).toBe(user.name.charAt(0).toUpperCase());
    });
  });

  it('should prevent concurrent requests through the guard clause', () => {
    const req = start();
    component.loadUsers(); component.loadUsers();
    http.expectNone(() => true);
    expect(component.isLoading()).toBe(true);
    succeed(req);
  });

  it('should prevent extra requests from a disabled refresh button', () => {
    const req = start();
    refreshButton().click();
    http.expectNone(() => true);
    succeed(req);
  });

  it('should refresh via the button and replace previous records', () => {
    succeed(start());
    refreshButton().click(); fixture.detectChanges();
    expect(component.isLoading()).toBe(true);
    expect(cards()).toHaveLength(0);
    const req = http.expectOne({ method: 'GET', url: API_URL });
    succeed(req, [mockUsers()[1]]);
    expect(component.users()).toEqual([mockUsers()[1]]);
    expect(cards()).toHaveLength(1);
    expect(element('.users-result__count').textContent?.trim()).toBe('1 kullanıcı bulundu.');
  });

  it.each([[404, 'Not Found'], [500, 'Internal Server Error'], [503, 'Service Unavailable']] as const)(
    'should display a friendly error and stop loading after HTTP %i', (status, statusText) => {
      fail(start(), status, statusText);
      expect(component.error()).toBe(errorMessage);
      expect(component.isLoading()).toBe(false);
      expect(element('.state-card--error').getAttribute('role')).toBe('alert');
      expect(element('.state-card--error').textContent).toContain(errorMessage);
      expect(query('.loading-spinner')).toBeNull();
      expect(cards()).toHaveLength(0);
      expect(refreshButton().disabled).toBe(false);
      expect(console.error).toHaveBeenCalledTimes(1);
    },
  );

  it('should handle a network failure without showing raw technical details', () => {
    start().error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(component.error()).toBe(errorMessage);
    expect(component.isLoading()).toBe(false);
    expect(element('.state-card--error').textContent).toContain(errorMessage);
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it('should clear an old error and recover via the retry button', () => {
    fail(start());
    element<HTMLButtonElement>('.state-card--error button').click(); fixture.detectChanges();
    expect(component.error()).toBeNull();
    expect(component.isLoading()).toBe(true);
    expect(query('.state-card--error')).toBeNull();
    succeed(http.expectOne({ method: 'GET', url: API_URL }));
    expect(component.isLoading()).toBe(false);
    expect(component.error()).toBeNull();
    expect(cards()).toHaveLength(2);
  });

  it('should allow retry after a second failed request', () => {
    fail(start());
    element<HTMLButtonElement>('.state-card--error button').click();
    fail(http.expectOne(API_URL));
    expect(component.isLoading()).toBe(false);
    element<HTMLButtonElement>('.state-card--error button').click();
    succeed(http.expectOne(API_URL));
    expect(cards()).toHaveLength(2);
    expect(component.error()).toBeNull();
  });

  it('should show empty state when API returns an empty array', () => {
    succeed(start(), []);
    expect(component.users()).toEqual([]);
    expect(component.isLoading()).toBe(false);
    expect(component.error()).toBeNull();
    expect(element('.state-card--empty').textContent).toContain('Kullanıcı bulunamadı');
    expect(element('.users-result__count').textContent?.trim()).toBe('0 kullanıcı bulundu.');
    expect(cards()).toHaveLength(0);
  });

  it('should reload from the empty-state button', () => {
    succeed(start(), []);
    element<HTMLButtonElement>('.state-card--empty button').click();
    succeed(http.expectOne(API_URL));
    expect(query('.state-card--empty')).toBeNull();
    expect(cards()).toHaveLength(2);
  });

  it('should replace a previous non-empty response with an empty response', () => {
    succeed(start());
    component.loadUsers();
    succeed(http.expectOne(API_URL), []);
    expect(component.users()).toEqual([]);
    expect(cards()).toHaveLength(0);
    expect(query('.state-card--empty')).not.toBeNull();
  });

  it('should retain the previous state on refresh failure but show the error instead of cards', () => {
    succeed(start());
    const previous = component.users();
    component.loadUsers();
    fail(http.expectOne(API_URL));
    expect(component.users()).toBe(previous);
    expect(component.error()).toBe(errorMessage);
    expect(cards()).toHaveLength(0);
    expect(query('.state-card--error')).not.toBeNull();
  });

  it('should cancel an outstanding HTTP request on component destruction and finalize loading', () => {
    const req = start();
    expect(component.isLoading()).toBe(true);
    fixture.destroy();
    expect(req.cancelled).toBe(true);
    expect(component.isLoading()).toBe(false);
    expect(component.error()).toBeNull();
    expect(component.users()).toEqual([]);
    expect(console.error).not.toHaveBeenCalled();
  });
});
