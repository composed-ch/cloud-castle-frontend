import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { jwtInterceptor } from './jwt-interceptor';
import { Auth } from '../services/auth';
import { environment } from '../../../environments/environment';

describe('jwtInterceptor', () => {
  const instancesUrl = `${environment.backendUrl}/instances`;
  let http: HttpClient;
  let httpMock: HttpTestingController;

  function setup() {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([jwtInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  }

  function authorizationSentTo(url: string) {
    http.get(url).subscribe();
    return httpMock.expectOne(url).request.headers.get('Authorization');
  }

  beforeEach(() => localStorage.clear());

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('sends the token with requests to the backend while logged in', () => {
    localStorage.setItem('jwt', 'token');
    setup();

    expect(authorizationSentTo(instancesUrl)).toBe('Bearer token');
  });

  it('does not send the token with the login request', () => {
    localStorage.setItem('jwt', 'token');
    setup();

    expect(authorizationSentTo(`${environment.backendUrl}/login`)).toBeNull();
  });

  it('sends no token while logged out', () => {
    setup();

    expect(authorizationSentTo(instancesUrl)).toBeNull();
  });

  it('stops sending the token after logout', () => {
    localStorage.setItem('jwt', 'token');
    setup();
    TestBed.inject(Auth).logout();

    expect(authorizationSentTo(instancesUrl)).toBeNull();
  });

  describe('outside the backend', () => {
    beforeEach(() => {
      localStorage.setItem('jwt', 'token');
      setup();
    });

    it('sends no token to other hosts', () => {
      expect(authorizationSentTo('https://example.com/instances')).toBeNull();
    });

    it('sends no token to hosts that only start like the backend', () => {
      expect(authorizationSentTo(`${environment.backendUrl}.example.com/instances`)).toBeNull();
    });

    it('sends no token when loading files from the frontend itself', () => {
      expect(authorizationSentTo('/assets/i18n/de.json')).toBeNull();
    });
  });
});
