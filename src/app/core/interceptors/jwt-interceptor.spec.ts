import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { jwtInterceptor } from './jwt-interceptor';
import { Auth } from '../services/auth';

describe('jwtInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([jwtInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  }

  beforeEach(() => localStorage.clear());

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('sends the token with requests while logged in', () => {
    localStorage.setItem('jwt', 'token');
    setup();

    http.get('/api/instances').subscribe();

    expect(httpMock.expectOne('/api/instances').request.headers.get('Authorization')).toBe('Bearer token');
  });

  it('does not send the token with the login request', () => {
    localStorage.setItem('jwt', 'token');
    setup();

    http.post('/api/login', {}).subscribe();

    expect(httpMock.expectOne('/api/login').request.headers.has('Authorization')).toBe(false);
  });

  it('sends no token while logged out', () => {
    setup();

    http.get('/api/instances').subscribe();

    expect(httpMock.expectOne('/api/instances').request.headers.has('Authorization')).toBe(false);
  });

  it('stops sending the token after logout', () => {
    localStorage.setItem('jwt', 'token');
    setup();
    TestBed.inject(Auth).logout();

    http.get('/api/instances').subscribe();

    expect(httpMock.expectOne('/api/instances').request.headers.has('Authorization')).toBe(false);
  });
});
