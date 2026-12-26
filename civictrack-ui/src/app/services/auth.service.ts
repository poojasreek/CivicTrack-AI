import { Injectable, computed, signal } from '@angular/core';

export type UserRole = 'Citizen' | 'Admin';

export interface AuthUser {
  name: string;
  email: string;
  role: UserRole;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storageKey = 'civictrack-auth-user';
  readonly currentUser = signal<AuthUser | null>(this.restoreUser());
  readonly isAuthenticated = computed(() => this.currentUser() !== null);
  readonly isCitizen = computed(() => this.currentUser()?.role === 'Citizen');
  readonly isAdmin = computed(() => this.currentUser()?.role === 'Admin');

  login(email: string, password: string, role: UserRole): boolean {
    const normalizedEmail = email.trim().toLowerCase();
    const credentialsAreValid =
      role === 'Citizen'
        ? normalizedEmail === 'citizen@test.com' && password === 'Citizen@123'
        : normalizedEmail === 'admin@test.com' && password === 'Admin@123';

    if (!credentialsAreValid) {
      return false;
    }

    const user: AuthUser = {
      name: role === 'Admin' ? 'Rajesh Kumar' : 'Anita Sharma',
      email: normalizedEmail,
      role,
    };
    this.currentUser.set(user);
    localStorage.setItem(this.storageKey, JSON.stringify(user));
    return true;
  }

  logout(): void {
    this.currentUser.set(null);
    localStorage.removeItem(this.storageKey);
  }

  hasRole(role: UserRole): boolean {
    return this.currentUser()?.role === role;
  }

  private restoreUser(): AuthUser | null {
    const storedUser = localStorage.getItem(this.storageKey);
    if (!storedUser) {
      return null;
    }

    try {
      const user = JSON.parse(storedUser) as AuthUser;
      return user.role === 'Citizen' || user.role === 'Admin' ? user : null;
    } catch {
      localStorage.removeItem(this.storageKey);
      return null;
    }
  }
}
