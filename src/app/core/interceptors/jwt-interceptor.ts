import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Auth } from '../services/auth';
import { environment } from '../../../environments/environment';

const backendPrefix = `${environment.backendUrl}/`;
const loginUrl = `${environment.backendUrl}/login`;

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(Auth).token();

  if (token && req.url.startsWith(backendPrefix) && req.url !== loginUrl) {
    const cloned = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
    return next(cloned);
  }

  return next(req);
};
