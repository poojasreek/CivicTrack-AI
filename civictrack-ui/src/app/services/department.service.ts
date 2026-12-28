import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, tap, throwError } from 'rxjs';
import { environment } from '../../environment';

export interface Department {
  id: number;
  name: string;
  description: string;
  contactEmail: string;
}

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly http = inject(HttpClient);
  readonly departments = signal<Department[]>([]);
  readonly isLoading = signal(false);
  readonly error = signal('');

  loadDepartments(): Observable<Department[]> {
    this.isLoading.set(true);
    this.error.set('');
    return this.http.get<unknown[]>(`${environment.apiUrl}/Departments`).pipe(
      map((items) => items.map((item) => this.normalizeDepartment(item))),
      tap((items) => this.departments.set(items)),
      catchError((error: HttpErrorResponse) => this.handleError(error)),
      finalize(() => this.isLoading.set(false)),
    );
  }

  addDepartment(name: string, description: string, contactEmail: string): Observable<Department> {
    const cleanName = name.trim();
    const cleanDescription = description.trim();
    if (!cleanName || !cleanDescription || !this.isValidEmail(contactEmail)) {
      return throwError(() => new Error('Department name, description, and valid contact email are required.'));
    }
    return this.http
      .post<unknown>(`${environment.apiUrl}/Departments`, {
        name: cleanName,
        description: cleanDescription,
        contactEmail: contactEmail.trim(),
      })
      .pipe(
        map((item) => this.normalizeDepartment(item)),
        tap((department) => this.departments.update((items) => [...items, department])),
      );
  }

  updateDepartment(id: number, name: string, description: string, contactEmail: string): Observable<Department> {
    const cleanName = name.trim();
    const cleanDescription = description.trim();
    if (!cleanName || !cleanDescription || !this.isValidEmail(contactEmail)) {
      return throwError(() => new Error('Department name, description, and valid contact email are required.'));
    }
    return this.http
      .put<unknown>(`${environment.apiUrl}/Departments/${id}`, {
        name: cleanName,
        description: cleanDescription,
        contactEmail: contactEmail.trim(),
      })
      .pipe(
        map((item) => {
          const existing = this.departments().find((department) => department.id === id);
          const normalized = item ? this.normalizeDepartment(item) : null;
          return normalized?.id
            ? normalized
            : {
                ...existing,
                id,
                name: cleanName,
                description: cleanDescription,
                contactEmail: contactEmail.trim(),
              };
        }),
        tap((department) => this.departments.update((items) =>
          items.map((item) => item.id === id ? department : item),
        )),
      );
  }

  deleteDepartment(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/Departments/${id}`).pipe(
      tap(() => this.departments.update((items) => items.filter((item) => item.id !== id))),
    );
  }

  private isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }

  private normalizeDepartment(raw: unknown): Department {
    const item = raw as Record<string, unknown>;
    const read = (camel: string, pascal: string): unknown => item[camel] ?? item[pascal];
    return {
      id: Number(read('id', 'Id') ?? 0),
      name: String(read('name', 'Name') ?? ''),
      description: String(read('description', 'Description') ?? ''),
      contactEmail: String(read('contactEmail', 'ContactEmail') ?? ''),
    };
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    this.error.set(
      error.status === 0
        ? 'Unable to connect to the server.'
        : error.error?.message || 'Unable to load departments.',
    );
    return throwError(() => error);
  }
}
