import { inject } from '@angular/core';
import {
  CanActivateFn,
  Router
} from '@angular/router';

import {
  AuthService
} from '../application/auth.service';

export const authGuard: CanActivateFn =
  async () => {

    const auth = inject(AuthService);
    const router = inject(Router);

    const account = await auth.refresh();

    if (!account) {
      return router.createUrlTree(['/sign-in']);
    }

    if (!account.organizationId) {

      if (auth.getInvitation()) {
        return router.createUrlTree([
          '/accept-invitation'
        ]);
      }

      return router.createUrlTree([
        '/register-organization'
      ]);
    }

    return true;
  };

export const onboardingGuard: CanActivateFn =
  async () => {

    const auth = inject(AuthService);
    const router = inject(Router);

    const account = await auth.refresh();

    if (!account) {
      return router.createUrlTree(['/sign-in']);
    }

    if (account.organizationId) {
      return router.createUrlTree(['/organization']);
    }

    if (auth.getInvitation()) {
      return router.createUrlTree([
        '/accept-invitation'
      ]);
    }

    return true;
  };

export const adminGuard: CanActivateFn =
  async () => {

    const auth = inject(AuthService);
    const router = inject(Router);

    const account = await auth.refresh();

    if (!account) {
      return router.createUrlTree(['/sign-in']);
    }

    if (!account.organizationId) {
      return router.createUrlTree([
        '/register-organization'
      ]);
    }

    return account.role === 'ADMIN'
      ? true
      : router.createUrlTree(['/organization']);
  };