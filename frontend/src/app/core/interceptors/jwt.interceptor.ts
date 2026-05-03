import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';
import { ConfirmService } from '../services/confirm.service';
import { catchError, throwError } from 'rxjs';
import { Router } from '@angular/router';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);
  const token = auth.getToken();

  let authReq = req;
  if (token) {
    authReq = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    });
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // Check for both 401 status and the specific Supabase/Backend error message
      const isJwtExpired = error.status === 401 || (error.error && error.error.error === 'JWT expired');
      
      if (isJwtExpired) {
        if (!auth.isSessionExpired()) {
          // Mandatory dialog before redirect
          const confirm = inject(ConfirmService);
          confirm.confirm({
            title: 'Session Expired',
            message: 'Your login session has expired for security reasons. Please login again to continue.',
            confirmText: 'Login Now',
            cancelText: 'Stay on Page (Data Hidden)',
            isDestructive: true
          }).then(() => {
            auth.notifySessionExpired();
          });
        }
      }
      return throwError(() => error);
    })
  );
};
