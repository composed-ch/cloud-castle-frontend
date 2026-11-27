import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/**
 * Interceptor function to handle 401 Unauthorized responses globally.
 * It logs the user out and redirects the user to the login page.
 * A 401 from the login request itself means wrong credentials, not an
 * expired session, so it is passed through unchanged.
 */
export const unauthorizedInterceptor: HttpInterceptorFn = (req, next) => {
    const router = inject(Router);
    const auth = inject(AuthService);
    return next(req).pipe(
        catchError((error: HttpErrorResponse) => {
            if (error.status === 401 && !req.url.endsWith('/login')) {
                console.error('401 Unauthorized: Token expired or invalid. Redirecting to login.');
                auth.logout();
                router.navigate(['/login']);
                return throwError(() => new Error('Session expired. Redirected to login.'));
            }
            return throwError(() => error);
        })
    );
};