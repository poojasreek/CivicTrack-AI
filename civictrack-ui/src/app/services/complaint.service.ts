
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, tap, throwError } from 'rxjs';
import { environment } from '../../environment';

export type ComplaintStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected';
export type ComplaintSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type ComplaintCategory =
  | 'Roads & Infrastructure'
  | 'Water Supply'
  | 'Sanitation'
  | 'Street Lighting'
  | 'Public Safety'
  | 'Other';

export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  status: ComplaintStatus;
  location: string;
  citizenName?: string;
  submittedAt: string;
  updatedAt: string;
  departmentId?: number;
  statusHistory?: Array<{ status: ComplaintStatus; changedAt: string }>;
}

@Injectable({ providedIn: 'root' })
export class ComplaintService {
  private readonly http = inject(HttpClient);
  readonly complaints = signal<Complaint[]>([]);
  readonly isLoading = signal(false);
  readonly error = signal('');

  loadComplaints(): Observable<Complaint[]> {
    this.isLoading.set(true);
    this.error.set('');
    return this.http.get<unknown[]>(`${environment.apiUrl}/Complaints`).pipe(
      map((items) => items.map((item) => this.normalizeComplaint(item))),
      tap((items) => this.complaints.set(items)),
      catchError((error: HttpErrorResponse) => this.handleError(error)),
      finalize(() => this.isLoading.set(false)),
    );
  }

  getComplaint(id: string): Observable<Complaint> {
    return this.http
      .get<unknown>(`${environment.apiUrl}/Complaints/${encodeURIComponent(id)}`)
      .pipe(map((item) => this.normalizeComplaint(item)));
  }

  addComplaint(input: Omit<Complaint, 'id' | 'status' | 'submittedAt' | 'updatedAt' | 'citizenName' | 'departmentId' | 'statusHistory'>): Observable<Complaint> {
    return this.http
      .post<unknown>(`${environment.apiUrl}/Complaints`, {
        title: input.title,
        description: input.description,
        category: input.category,
        severity: input.severity,
        location: input.location,
      })
      .pipe(
        map((item) => this.normalizeComplaint(item)),
        tap((complaint) => this.complaints.update((items) => [complaint, ...items])),
      );
  }

  updateComplaint(id: string, input: {
    title: string;
    description: string;
    category: ComplaintCategory;
    severity: ComplaintSeverity;
    location: string;
  }): Observable<Complaint> {
    return this.http
      .put<unknown>(`${environment.apiUrl}/Complaints/${encodeURIComponent(id)}`, input)
      .pipe(
        map((item) => this.normalizeComplaint(item)),
        tap((complaint) => this.complaints.update((items) => items.map((item) => item.id === id ? complaint : item))),
      );
  }

  updateStatus(id: string, status: ComplaintStatus): Observable<Complaint> {
    return this.http
      .put<unknown>(`${environment.apiUrl}/Complaints/${encodeURIComponent(id)}/status`, { status })
      .pipe(
        map((item) => {
          const existing = this.complaints().find((complaint) => complaint.id === id);
          if (!item) {
            return existing
              ? {
                  ...existing,
                  status,
                  updatedAt: new Date().toISOString(),
                  statusHistory: [
                    ...(existing.statusHistory ?? []),
                    { status, changedAt: new Date().toISOString() },
                  ],
                }
              : this.normalizeComplaint(item);
          }
          const updated = this.normalizeComplaint(item);
          return updated.id ? updated : { ...existing!, status };
        }),
        tap((updated) => this.complaints.update((items) =>
          items.map((item) => item.id === id ? { ...item, ...updated, id: item.id } : item),
        )),
      );
  }

  assignDepartment(id: string, departmentId: number | undefined): Observable<Complaint> {
    return this.http
      .put<unknown>(`${environment.apiUrl}/Complaints/${encodeURIComponent(id)}/department`, { departmentId: departmentId ?? null })
      .pipe(
        map((item) => {
          const existing = this.complaints().find((complaint) => complaint.id === id);
          if (!item) {
            return existing
              ? { ...existing, departmentId, updatedAt: new Date().toISOString() }
              : this.normalizeComplaint(item);
          }
          const updated = this.normalizeComplaint(item);
          return updated.id ? updated : { ...existing!, departmentId };
        }),
        tap((updated) => this.complaints.update((items) =>
          items.map((item) => item.id === id ? { ...item, ...updated, id: item.id } : item),
        )),
      );
  }

  unassignDepartment(departmentId: number): void {
    const affected = this.complaints().filter((item) => item.departmentId === departmentId);
    for (const complaint of affected) {
      this.assignDepartment(complaint.id, undefined).subscribe();
    }
  }

  private normalizeComplaint(raw: unknown): Complaint {
    if (!raw) {
      return {
        id: '',
        title: '',
        description: '',
        category: '' as ComplaintCategory,
        severity: '' as ComplaintSeverity,
        status: 'Submitted',
        location: '',
        submittedAt: '',
        updatedAt: '',
      };
    }
    const item = raw as Record<string, unknown>;
    const read = (camel: string, pascal: string): unknown => item[camel] ?? item[pascal];
    const history = (read('statusHistory', 'StatusHistory') as unknown[] | undefined) ?? [];
    return {
      id: String(read('id', 'Id') ?? ''),
      title: String(read('title', 'Title') ?? ''),
      description: String(read('description', 'Description') ?? ''),
      category: String(read('category', 'Category') ?? '') as ComplaintCategory,
      severity: String(read('severity', 'Severity') ?? '') as ComplaintSeverity,
      status: String(read('status', 'Status') ?? 'Submitted') as ComplaintStatus,
      location: String(read('location', 'Location') ?? ''),
      citizenName: String(read('citizenName', 'CitizenName') ?? ''),
      submittedAt: String(read('submittedAt', 'SubmittedAt') ?? ''),
      updatedAt: String(read('updatedAt', 'UpdatedAt') ?? ''),
      departmentId: (read('departmentId', 'DepartmentId') as number | null) ?? undefined,
      statusHistory: history.map((entry) => {
        const statusEntry = entry as Record<string, unknown>;
        return {
          status: String(statusEntry['status'] ?? statusEntry['Status'] ?? '') as ComplaintStatus,
          changedAt: String(statusEntry['changedAt'] ?? statusEntry['ChangedAt'] ?? ''),
        };
      }),
    };
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    this.error.set(
      error.status === 0
        ? 'Unable to connect to the server.'
        : error.error?.message || 'Unable to load complaints.',
    );
    return throwError(() => error);
  }
}
