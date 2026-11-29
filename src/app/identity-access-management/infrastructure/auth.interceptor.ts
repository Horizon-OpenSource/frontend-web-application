import { inject } from '@angular/core';
import { HttpInterceptorFn } from '@angular/common/http';

import { AuthService } from '../application/auth.service';

import {
  BACKEND_API_BASE_URL
} from '../../shared/infrastructure/api/api.config';

export const authInterceptor: HttpInterceptorFn =
  (request, next) => {

    const baseUrl =
      BACKEND_API_BASE_URL.replace(/\/+$/, '');

    const belongsToBackend =
      request.url === baseUrl
      || request.url.startsWith(`${baseUrl}/`)
      || request.url.startsWith(`${baseUrl}?`);

    if (!belongsToBackend) {
      return next(request);
    }

    const token = inject(AuthService).getToken();

    if (!token) {
      return next(request);
    }

    return next(
      request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      })
    );
  };