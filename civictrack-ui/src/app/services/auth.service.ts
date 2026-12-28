import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { environment } from '../../environment';

export type UserRole = 'Citizen' | 'Admin';

export interface AuthUser {
  name: string;
  email: string;
  role: UserRole;
  token?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly storageKey = 'civictrack-auth-user';
  private readonly tokenKey = 'civictrack-auth-token';
  readonly currentUser = signal<AuthUser | null>(this.restoreUser());
  readonly isAuthenticated = computed(() =>
    this.currentUser() !== null && sessionStorage.getItem(this.tokenKey) !== null,
  );
  readonly isCitizen = computed(() => this.currentUser()?.role === 'Citizen');
  readonly isAdmin = computed(() => this.currentUser()?.role === 'Admin');

  login(email: string, password: string, role: UserRole): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${environment.apiUrl}/Auth/login`, {
        email: email.trim(),
        password,
        role,
      })
      .pipe(
        tap((response) => {
          const normalizedRole = this.normalizeRole(response.role);
          const user: AuthUser = {
            name: response.name,
            email: response.email,
            role: normalizedRole,
            token: response.token,
          };
          this.currentUser.set(user);
          if (response.token) {
            sessionStorage.setItem(this.tokenKey, response.token);
          }
          sessionStorage.setItem(this.storageKey, JSON.stringify(user));
        }),
        catchError((error: HttpErrorResponse) => throwError(() => error)),
      );
  }

  logout(): void {
    this.currentUser.set(null);
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.storageKey);
  }

  hasRole(role: UserRole): boolean {
    return this.currentUser()?.role === role;
  }

  private restoreUser(): AuthUser | null {
    const storedUser = sessionStorage.getItem(this.storageKey);
    if (!storedUser) {
      return null;
    }

    try {
      const user = JSON.parse(storedUser) as AuthUser;
      return user.role === 'Citizen' || user.role === 'Admin' ? user : null;
    } catch {
      sessionStorage.removeItem(this.storageKey);
      return null;
    }
  }

  private normalizeRole(role: string): UserRole {
    return role?.toLowerCase() === 'admin' ? 'Admin' : 'Citizen';
  }
}
