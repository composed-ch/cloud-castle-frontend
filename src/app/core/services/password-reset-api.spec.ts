import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PasswordResetApi } from './password-reset-api';
import { environment } from '../../../environments/environment';

describe('PasswordResetApi', () => {
  let api: PasswordResetApi;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(PasswordResetApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  describe('requestReset', () => {
    const url = `${environment.backendUrl}/password/reset`;

    function requestReset() {
      const events: string[] = [];
      api.requestReset('alice@example.com').subscribe({
        next: () => events.push('next'),
        error: () => events.push('error'),
        complete: () => events.push('complete'),
      });
      return events;
    }

    it('sends the email address', () => {
      requestReset();

      expect(httpMock.expectOne(url).request.body).toEqual({ email: 'alice@example.com' });
    });

    it('completes when the backend accepts the request', () => {
      const events = requestReset();
      httpMock.expectOne(url).flush(null);

      expect(events).toEqual(['next', 'complete']);
    });

    it('completes the same way when the backend fails, so nobody learns whether the email exists', () => {
      const events = requestReset();
      httpMock.expectOne(url).flush(null, { status: 404, statusText: 'Not Found' });

      expect(events).toEqual(['next', 'complete']);
    });
  });

  describe('confirmReset', () => {
    const url = `${environment.backendUrl}/password/new`;

    it('reports success', () => {
      let result: boolean | undefined;
      api.confirmReset('alice@example.com', 'token', 'secret').subscribe((r) => (result = r));

      const req = httpMock.expectOne(url);
      expect(req.request.body).toEqual({
        email: 'alice@example.com',
        token: 'token',
        password: 'secret',
      });
      req.flush(null);

      expect(result).toBe(true);
    });

    it('reports failure', () => {
      let result: boolean | undefined;
      api.confirmReset('alice@example.com', 'token', 'secret').subscribe((r) => (result = r));
      httpMock.expectOne(url).flush(null, { status: 400, statusText: 'Bad Request' });

      expect(result).toBe(false);
    });
  });
});
