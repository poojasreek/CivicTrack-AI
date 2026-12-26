
import { Injectable, signal } from '@angular/core';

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
  citizenName: string;
  submittedAt: string;
  updatedAt: string;
  departmentId?: number;
  statusHistory?: Array<{ status: ComplaintStatus; changedAt: string }>;
}

@Injectable({ providedIn: 'root' })
export class ComplaintService {
  private readonly storageKey = 'civictrack-complaints';

  readonly complaints = signal<Complaint[]>(this.restoreComplaints());

  addComplaint(input: Omit<Complaint, 'id' | 'status' | 'submittedAt' | 'updatedAt'>): Complaint {
    const now = new Date().toISOString();
    const nextNumber = 1049 + this.complaints().filter((item) => item.id.startsWith('CT-2026-1049')).length;
    const complaint: Complaint = {
      ...input,
      id: `CT-2026-${nextNumber}`,
      status: 'Submitted',
      submittedAt: now,
      updatedAt: now,
      statusHistory: [{ status: 'Submitted', changedAt: now }],
    };
    this.complaints.update((items) => [complaint, ...items]);
    this.persist();
    return complaint;
  }

  updateStatus(id: string, status: ComplaintStatus): void {
    const updatedAt = new Date().toISOString();
    this.complaints.update((items) =>
      items.map((item) =>
        item.id === id
          ? {
              ...item,
              status,
              updatedAt,
              statusHistory: [
                ...(item.statusHistory ?? []),
                { status, changedAt: updatedAt },
              ],
            }
          : item,
      ),
    );
    this.persist();
  }

  assignDepartment(id: string, departmentId: number | undefined): void {
    const updatedAt = new Date().toISOString();
    this.complaints.update((items) =>
      items.map((item) =>
        item.id === id ? { ...item, departmentId, updatedAt } : item,
      ),
    );
    this.persist();
  }

  unassignDepartment(departmentId: number): void {
    this.complaints.update((items) =>
      items.map((item) =>
        item.departmentId === departmentId ? { ...item, departmentId: undefined } : item,
      ),
    );
    this.persist();
  }

  private restoreComplaints(): Complaint[] {
    const storedComplaints = localStorage.getItem(this.storageKey);
    if (storedComplaints) {
      try {
        const parsed = JSON.parse(storedComplaints) as Complaint[];
        if (Array.isArray(parsed)) {
          return parsed.map((complaint) => ({
            ...complaint,
            statusHistory:
              complaint.statusHistory ?? [{ status: complaint.status, changedAt: complaint.updatedAt }],
          }));
        }
      } catch {
        localStorage.removeItem(this.storageKey);
      }
    }

    return [
      {
      id: 'CT-2026-1048',
      title: 'Large pothole near school entrance',
      description: 'A deep pothole is obstructing traffic and creating a hazard for school children.',
      category: 'Roads & Infrastructure',
      severity: 'High',
      status: 'In Progress',
      location: 'Ward 12, MG Road',
      citizenName: 'Anita Sharma',
      submittedAt: '2026-12-24T09:30:00',
      updatedAt: '2026-12-25T14:20:00',
      statusHistory: [
        { status: 'Submitted', changedAt: '2026-12-24T09:30:00' },
        { status: 'Under Review', changedAt: '2026-12-24T12:10:00' },
        { status: 'In Progress', changedAt: '2026-12-25T14:20:00' },
      ],
    },
    {
      id: 'CT-2026-1047',
      title: 'Water leakage at community tap',
      description: 'Continuous water leakage has flooded the pavement outside the community tap.',
      category: 'Water Supply',
      severity: 'Medium',
      status: 'Under Review',
      location: 'Ward 8, Lake Colony',
      citizenName: 'Rahul Verma',
      submittedAt: '2026-12-23T11:15:00',
      updatedAt: '2026-12-24T10:05:00',
      statusHistory: [
        { status: 'Submitted', changedAt: '2026-12-23T11:15:00' },
        { status: 'Under Review', changedAt: '2026-12-24T10:05:00' },
      ],
    },
    {
      id: 'CT-2026-1046',
      title: 'Garbage not collected for three days',
      description: 'Waste bins are overflowing and creating unsanitary conditions.',
      category: 'Sanitation',
      severity: 'Critical',
      status: 'Submitted',
      location: 'Ward 5, Market Area',
      citizenName: 'Meera Nair',
      submittedAt: '2026-12-22T17:40:00',
      updatedAt: '2026-12-22T17:40:00',
      statusHistory: [{ status: 'Submitted', changedAt: '2026-12-22T17:40:00' }],
    },
    {
      id: 'CT-2026-1045',
      title: 'Street light remains switched off',
      description: 'The street light outside house 42 has been non-functional for a week.',
      category: 'Street Lighting',
      severity: 'Low',
      status: 'Resolved',
      location: 'Ward 3, Park Street',
      citizenName: 'Kiran Patel',
      submittedAt: '2026-12-20T18:10:00',
      updatedAt: '2026-12-23T08:45:00',
      statusHistory: [
        { status: 'Submitted', changedAt: '2026-12-20T18:10:00' },
        { status: 'Resolved', changedAt: '2026-12-23T08:45:00' },
      ],
      },
    ];
  }

  private persist(): void {
    localStorage.setItem(this.storageKey, JSON.stringify(this.complaints()));
  }
}
