import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environment';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const router = inject(Router);
  const token = sessionStorage.getItem('civictrack-auth-token');

  const authorizedRequest =
    token && request.url.startsWith(environment.apiUrl)
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;

  return next(authorizedRequest).pipe(
    catchError((error) => {
      if (error.status === 401) {
        sessionStorage.removeItem('civictrack-auth-token');
        sessionStorage.removeItem('civictrack-auth-user');
        void router.navigateByUrl('/login');
      }
      return throwError(() => error);
    }),
  );
};
