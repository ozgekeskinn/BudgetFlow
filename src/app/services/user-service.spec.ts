import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserService } from './user-service';
import type { User } from '../models/user.model';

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

describe('UserService - HTTP integration', () => {
  let service: UserService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should create without sending a request', () => {
    expect(service).toBeTruthy();
    http.expectNone(() => true);
  });

  it('should return a cold Observable without sending a request before subscription', () => {
    const users$ = service.getUsers();
    expect(typeof users$.subscribe).toBe('function');
    http.expectNone(() => true);
  });

  it('should issue exactly one GET to the users endpoint without a body', () => {
    service.getUsers().subscribe();
    const req = http.expectOne({ method: 'GET', url: API_URL });
    expect(req.request.body).toBeNull();
    expect(req.request.params.keys()).toEqual([]);
    req.flush([]);
  });

  it('should deliver the complete typed response including nested data', () => {
    const expected = mockUsers();
    const next = vi.fn<(users: User[]) => void>();
    service.getUsers().subscribe({ next });
    http.expectOne(API_URL).flush(expected);
    expect(next).toHaveBeenCalledExactlyOnceWith(expected);
  });

  it('should complete after the successful response', () => {
    const next = vi.fn(); const complete = vi.fn(); const error = vi.fn();
    const sub = service.getUsers().subscribe({ next, complete, error });
    expect(complete).not.toHaveBeenCalled();
    http.expectOne(API_URL).flush(mockUsers());
    expect(next).toHaveBeenCalledTimes(1);
    expect(complete).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
    expect(sub.closed).toBe(true);
  });

  it('should return an empty array unchanged', () => {
    const next = vi.fn();
    service.getUsers().subscribe({ next });
    http.expectOne(API_URL).flush([]);
    expect(next).toHaveBeenCalledExactlyOnceWith([]);
  });

  it('should send an independent request for each subscription', () => {
    const users$ = service.getUsers();
    const first = vi.fn(); const second = vi.fn();
    users$.subscribe(first); users$.subscribe(second);
    const requests = http.match({ method: 'GET', url: API_URL });
    expect(requests).toHaveLength(2);
    requests[0].flush(mockUsers()); requests[1].flush([]);
    expect(first).toHaveBeenCalledExactlyOnceWith(mockUsers());
    expect(second).toHaveBeenCalledExactlyOnceWith([]);
  });

  it.each([[400, 'Bad Request'], [404, 'Not Found'], [500, 'Internal Server Error'], [503, 'Service Unavailable']] as const)(
    'should propagate HTTP %i without emitting data or completing', (status, statusText) => {
      const next = vi.fn(); const error = vi.fn(); const complete = vi.fn();
      service.getUsers().subscribe({ next, error, complete });
      http.expectOne(API_URL).flush({ message: 'Test error' }, { status, statusText });
      expect(error).toHaveBeenCalledTimes(1);
      const failure = error.mock.calls[0][0];
      expect(failure).toBeInstanceOf(HttpErrorResponse);
      expect(failure).toMatchObject({ status, statusText, url: API_URL, error: { message: 'Test error' } });
      expect(next).not.toHaveBeenCalled(); expect(complete).not.toHaveBeenCalled();
    },
  );

  it('should propagate a network failure with status zero', () => {
    const error = vi.fn(); const next = vi.fn();
    service.getUsers().subscribe({ next, error });
    http.expectOne(API_URL).error(new ProgressEvent('error'));
    expect(error).toHaveBeenCalledTimes(1);
    expect(error.mock.calls[0][0]).toBeInstanceOf(HttpErrorResponse);
    expect(error.mock.calls[0][0].status).toBe(0);
    expect(next).not.toHaveBeenCalled();
  });

  it('should cancel a pending request when unsubscribed', () => {
    const next = vi.fn(); const error = vi.fn(); const complete = vi.fn();
    const subscription = service.getUsers().subscribe({ next, error, complete });
    const req = http.expectOne(API_URL);
    subscription.unsubscribe();
    expect(req.cancelled).toBe(true);
    expect(subscription.closed).toBe(true);
    expect(next).not.toHaveBeenCalled(); expect(error).not.toHaveBeenCalled(); expect(complete).not.toHaveBeenCalled();
  });
});
