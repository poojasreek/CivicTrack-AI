import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, throwError } from 'rxjs';
import { environment } from '../../environment';

export interface DashboardSummary {
  totalComplaints: number;
  submittedComplaints: number;
  pendingComplaints: number;
  inProgressComplaints: number;
  resolvedComplaints: number;
  rejectedComplaints: number;
  activeComplaints: number;
  criticalComplaints: number;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  readonly summary = signal<DashboardSummary | null>(null);
  readonly isLoading = signal(false);
  readonly error = signal('');

  loadSummary(): Observable<DashboardSummary> {
    this.isLoading.set(true);
    this.error.set('');
    return this.http.get<unknown>(`${environment.apiUrl}/Dashboard/summary`).pipe(
      map((item) => this.normalizeSummary(item)),
      catchError((error: HttpErrorResponse) => {
        this.error.set(
          error.status === 0
            ? 'Unable to connect to the server.'
            : error.error?.message || 'Unable to load dashboard statistics.',
        );
        return throwError(() => error);
      }),
      finalize(() => this.isLoading.set(false)),
    );
  }

  private normalizeSummary(raw: unknown): DashboardSummary {
    const item = raw as Record<string, unknown>;
    const read = (camel: string, pascal: string): unknown => item[camel] ?? item[pascal];
    const numberValue = (camel: string, pascal: string): number =>
      Number(read(camel, pascal) ?? 0);
    return {
      totalComplaints: numberValue('totalComplaints', 'TotalComplaints'),
      submittedComplaints: numberValue('submittedComplaints', 'SubmittedComplaints'),
      pendingComplaints: numberValue('pendingComplaints', 'PendingComplaints'),
      inProgressComplaints: numberValue('inProgressComplaints', 'InProgressComplaints'),
      resolvedComplaints: numberValue('resolvedComplaints', 'ResolvedComplaints'),
      rejectedComplaints: numberValue('rejectedComplaints', 'RejectedComplaints'),
      activeComplaints: numberValue('activeComplaints', 'ActiveComplaints'),
      criticalComplaints: numberValue('criticalComplaints', 'CriticalComplaints'),
    };
  }
}
