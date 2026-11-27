import type { Mock } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { Auth, LoginResult } from './auth';
import { jwtInterceptor } from '../interceptors/jwt-interceptor';
import { unauthorizedInterceptor } from '../interceptors/unauthorized-interceptor';
import { environment } from '../../../environments/environment';

describe('Auth.login', () => {
  const loginUrl = `${environment.backendUrl}/login`;
  let auth: Auth;
  let httpMock: HttpTestingController;
  let navigate: Mock;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([jwtInterceptor, unauthorizedInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(Auth);
    httpMock = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    vi.spyOn(console, 'error').mockReturnValue(undefined);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('stores the session and reports success', () => {
    let result: LoginResult | undefined;
    auth.login('Alice', 'secret').subscribe((r) => (result = r));

    const req = httpMock.expectOne(loginUrl);
    expect(req.request.body).toEqual({ username: 'alice', password: 'secret' });
    req.flush({ token: 'jwt-token' });

    expect(result).toBe('success');
    expect(localStorage.getItem('jwt')).toBe('jwt-token');
    expect(localStorage.getItem('username')).toBe('alice');
    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.username()).toBe('alice');
  });

  it('reports invalid credentials on 401, without treating it as an expired session (B7)', () => {
    let result: LoginResult | undefined;
    auth.login('Alice', 'wrong').subscribe((r) => (result = r));
    httpMock.expectOne(loginUrl).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(result).toBe('invalid-credentials');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('reports a server error on 500 (B7)', () => {
    let result: LoginResult | undefined;
    auth.login('Alice', 'secret').subscribe((r) => (result = r));
    httpMock.expectOne(loginUrl).flush(null, { status: 500, statusText: 'Server Error' });

    expect(result).toBe('error');
  });

  it('reports a server error when the backend is unreachable (B7)', () => {
    let result: LoginResult | undefined;
    auth.login('Alice', 'secret').subscribe((r) => (result = r));
    httpMock.expectOne(loginUrl).error(new ProgressEvent('error'));

    expect(result).toBe('error');
  });
});
