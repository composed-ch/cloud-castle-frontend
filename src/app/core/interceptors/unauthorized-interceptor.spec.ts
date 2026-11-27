import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { unauthorizedInterceptor } from './unauthorized-interceptor';

describe('unauthorizedInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let navigate: Mock;

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('jwt', 'token');
    localStorage.setItem('username', 'alice');

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([unauthorizedInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    vi.spyOn(console, 'error').mockReturnValue(undefined);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  function respondWith(status: number) {
    let error: unknown;
    http.get('/instances').subscribe({ error: (e) => (error = e) });
    httpMock.expectOne('/instances').flush(null, { status, statusText: 'Error' });
    return error;
  }

  it('clears the whole session and redirects to /login on 401 (B3)', () => {
    const error = respondWith(401);

    expect(localStorage.getItem('jwt')).toBeNull();
    expect(localStorage.getItem('username')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['/login']);
    expect((error as { status: number }).status).toBe(401);
  });

  it('passes a 401 from the login request through unchanged (B7)', () => {
    let error: unknown;
    http.post('/login', {}).subscribe({ error: (e) => (error = e) });
    httpMock.expectOne('/login').flush(null, { status: 401, statusText: 'Unauthorized' });

    expect((error as { status: number }).status).toBe(401);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('keeps the session and passes other errors through', () => {
    const error = respondWith(500);

    expect(localStorage.getItem('jwt')).toBe('token');
    expect(localStorage.getItem('username')).toBe('alice');
    expect(navigate).not.toHaveBeenCalled();
    expect((error as { status: number }).status).toBe(500);
  });
});
