import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, catchError, of } from 'rxjs';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type LoginResult = 'success' | 'invalid-credentials' | 'error';

@Injectable({ providedIn: 'root' })
export class Auth {
  private http = inject(HttpClient);
  private readonly url = `${environment.backendUrl}/login`;
  private readonly jwt = signal(localStorage.getItem('jwt'));
  private readonly user = signal(localStorage.getItem('username'));

  readonly token = this.jwt.asReadonly();
  readonly username = this.user.asReadonly();
  readonly isLoggedIn = computed(() => !!this.jwt());

  login(username: string, password: string): Observable<LoginResult> {
    username = username.toLowerCase();
    return this.http.post<{ token: string }>(this.url, { username, password }).pipe(
      map((response: { token: string }): LoginResult => {
        localStorage.setItem('username', username);
        localStorage.setItem('jwt', response.token);
        this.user.set(username);
        this.jwt.set(response.token);
        return 'success';
      }),
      catchError((error: HttpErrorResponse) =>
        of<LoginResult>(error.status === 401 ? 'invalid-credentials' : 'error'),
      ),
    );
  }

  logout(): void {
    localStorage.removeItem('username');
    localStorage.removeItem('jwt');
    this.user.set(null);
    this.jwt.set(null);
  }
}
