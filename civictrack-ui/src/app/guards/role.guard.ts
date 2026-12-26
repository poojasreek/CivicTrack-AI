import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, UserRole } from '../services/auth.service';

export function roleGuard(allowedRole: UserRole): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    if (!authService.hasRole(allowedRole)) {
      return router.createUrlTree([
        authService.isAdmin() ? '/admin-dashboard' : '/citizen-dashboard',
      ]);
    }

    return true;
  };
}
