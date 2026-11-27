import { Injectable } from '@angular/core';
import { Observable, map, catchError, of } from 'rxjs';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type LoginResult = 'success' | 'invalid-credentials' | 'error';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly url = `${environment.backendUrl}/login`;

  constructor(private http: HttpClient) { }

  login(username: string, password: string): Observable<LoginResult> {
    username = username.toLowerCase();
    return this.http.post<{ token: string }>(this.url, { username, password }).pipe(
      map((response: { token: string; }): LoginResult => {
        localStorage.setItem('username', username);
        localStorage.setItem('jwt', response.token);
        return 'success';
      }),
      catchError((error: HttpErrorResponse) =>
        of<LoginResult>(error.status === 401 ? 'invalid-credentials' : 'error')
      )
    );
  }

  logout(): void {
    localStorage.removeItem('username');
    localStorage.removeItem('jwt');
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem('jwt');
  }

  get username(): string | null {
    return localStorage.getItem('username');
  }
}