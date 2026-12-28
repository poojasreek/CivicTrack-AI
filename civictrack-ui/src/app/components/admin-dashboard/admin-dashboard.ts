import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { ComplaintService, ComplaintStatus } from '../../services/complaint.service';
import { Department, DepartmentService } from '../../services/department.service';
import { DashboardService } from '../../services/dashboard.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  imports: [ReactiveFormsModule, FormsModule],
  selector: 'app-admin-dashboard',
  styleUrl: './admin-dashboard.css',
  templateUrl: './admin-dashboard.html',
})
export class AdminDashboard {
  private readonly formBuilder = inject(FormBuilder);
  readonly complaintService = inject(ComplaintService);
  readonly departmentService = inject(DepartmentService);
  readonly dashboardService = inject(DashboardService);
  readonly dashboardSummary = this.dashboardService.summary;
  readonly complaints = this.complaintService.complaints;
  readonly departments = this.departmentService.departments;
  readonly activeCount = computed(() => this.complaints().filter((item) => item.status !== 'Resolved' && item.status !== 'Rejected').length);
  readonly submittedCount = computed(() => this.complaints().filter((item) => item.status === 'Submitted').length);
  readonly resolvedCount = computed(() => this.complaints().filter((item) => item.status === 'Resolved').length);
  readonly inProgressCount = computed(() => this.complaints().filter((item) => item.status === 'In Progress').length);
  readonly rejectedCount = computed(() => this.complaints().filter((item) => item.status === 'Rejected').length);
  readonly pendingCount = computed(() =>
    this.complaints().filter((item) =>
      item.status === 'Submitted' || item.status === 'Under Review' || item.status === 'Assigned'
    ).length,
  );
  readonly statuses: ComplaintStatus[] = [
    'Submitted',
    'Under Review',
    'Assigned',
    'In Progress',
    'Resolved',
    'Rejected',
  ];
  readonly departmentForm = this.formBuilder.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    description: ['', [Validators.required, Validators.minLength(5)]],
    contactEmail: ['', [Validators.required, Validators.email]],
  });
  readonly complaintSearch = signal('');
  readonly complaintStatusFilter = signal<ComplaintStatus | 'All'>('All');
  readonly departmentSearch = signal('');
  readonly complaintStatuses: Array<ComplaintStatus | 'All'> = [
    'All',
    'Submitted',
    'Under Review',
    'Assigned',
    'In Progress',
    'Resolved',
    'Rejected',
  ];
  readonly selectedStatuses: Record<string, ComplaintStatus> = {};
  readonly selectedDepartments: Record<string, string> = {};
  readonly filteredComplaints = computed(() => {
    const query = this.complaintSearch().trim().toLowerCase();
    const status = this.complaintStatusFilter();
    return this.complaints().filter((complaint) => {
      const matchesStatus = status === 'All' || complaint.status === status;
      const departmentName = this.getDepartmentName(complaint.departmentId).toLowerCase();
      const matchesSearch =
        !query ||
        complaint.id.toLowerCase().includes(query) ||
        complaint.title.toLowerCase().includes(query) ||
        (complaint.citizenName?.toLowerCase().includes(query) ?? false) ||
        complaint.category.toLowerCase().includes(query) ||
        complaint.location.toLowerCase().includes(query) ||
        departmentName.includes(query);
      return matchesStatus && matchesSearch;
    });
  });
  readonly filteredDepartments = computed(() => {
    const query = this.departmentSearch().trim().toLowerCase();
    return this.departments().filter((department) =>
      !query ||
      department.name.toLowerCase().includes(query) ||
      department.description.toLowerCase().includes(query) ||
      department.contactEmail.toLowerCase().includes(query) ||
      String(department.id).includes(query),
    );
  });
  departmentSubmitted = false;
  editingDepartmentId: number | null = null;
  departmentMessage = '';
  departmentMessageType: 'success' | 'error' = 'success';
  statusMessage = '';

  constructor() {
    this.complaintService.loadComplaints().subscribe();
    this.departmentService.loadDepartments().subscribe();
    this.dashboardService.loadSummary().subscribe({
      next: (summary) => this.dashboardService.summary.set(summary),
    });
  }

  selectStatus(id: string, event: Event): void {
    this.selectedStatuses[id] = (event.target as HTMLSelectElement).value as ComplaintStatus;
  }

  updateStatus(id: string): void {
    const status = this.selectedStatuses[id] ?? this.complaints().find((item) => item.id === id)?.status;
    if (!status) {
      this.statusMessage = `Complaint ${id} could not be updated.`;
      return;
    }
    this.complaintService.updateStatus(id, status).subscribe({
      next: () => {
        this.statusMessage = `Complaint ${id} updated to ${status}.`;
        this.dashboardService.loadSummary().subscribe({
          next: (summary) => this.dashboardService.summary.set(summary),
        });
      },
      error: (error: HttpErrorResponse) => {
        this.statusMessage =
          error.status === 0
            ? 'Unable to connect to the server.'
            : error.error?.message || `Complaint ${id} could not be updated.`;
      },
    });
  }

  selectDepartment(id: string, event: Event): void {
    this.selectedDepartments[id] = (event.target as HTMLSelectElement).value;
  }

  assignDepartment(id: string): void {
    const selected = this.selectedDepartments[id];
    const departmentId = selected ? Number(selected) : undefined;
    this.complaintService.assignDepartment(id, departmentId).subscribe({
      next: () => {
        this.statusMessage = departmentId
          ? `Complaint ${id} assigned to ${this.getDepartmentName(departmentId)}.`
          : `Complaint ${id} is now unassigned.`;
      },
      error: (error: HttpErrorResponse) => {
        this.statusMessage =
          error.status === 0
            ? 'Unable to connect to the server.'
            : error.error?.message || `Complaint ${id} could not be assigned.`;
      },
    });
  }

  getDepartmentName(departmentId?: number): string {
    if (!departmentId) {
      return 'Unassigned';
    }
    return this.departments().find((department) => department.id === departmentId)?.name ?? 'Unassigned';
  }

  getDepartmentSelection(departmentId?: number): string {
    return departmentId ? String(departmentId) : '';
  }

  saveDepartment(): void {
    this.departmentSubmitted = true;
    if (this.departmentForm.invalid) {
      this.showDepartmentMessage('Enter a name, a description of at least 5 characters, and a valid contact email.', 'error');
      return;
    }

    const value = this.departmentForm.getRawValue();
    if (this.editingDepartmentId !== null) {
      this.departmentService.updateDepartment(
        this.editingDepartmentId,
        value.name,
        value.description,
        value.contactEmail,
      ).subscribe({
        next: (updated) => {
          this.showDepartmentMessage(`${updated.name} was updated successfully.`, 'success');
          this.cancelDepartmentEdit();
        },
        error: (error: HttpErrorResponse) => {
          this.showDepartmentMessage(
            error.status === 0
              ? 'Unable to connect to the server.'
              : error.error?.message || 'Department could not be updated.',
            'error',
          );
        },
      });
      return;
    } else {
      this.departmentService.addDepartment(
        value.name,
        value.description,
        value.contactEmail,
      ).subscribe({
        next: (created) => {
          this.showDepartmentMessage(`${created.name} was added successfully.`, 'success');
          this.cancelDepartmentEdit();
        },
        error: (error: HttpErrorResponse) => {
          this.showDepartmentMessage(
            error.status === 0
              ? 'Unable to connect to the server.'
              : error.error?.message || 'Department could not be added.',
            'error',
          );
        },
      });
    }
  }

  editDepartment(department: Department): void {
    this.editingDepartmentId = department.id;
    this.departmentSubmitted = false;
    this.departmentForm.reset({
      name: department.name,
      description: department.description,
      contactEmail: department.contactEmail,
    });
  }

  cancelDepartmentEdit(): void {
    this.editingDepartmentId = null;
    this.departmentSubmitted = false;
    this.departmentForm.reset({ name: '', description: '', contactEmail: '' });
  }

  deleteDepartment(department: Department): void {
    const confirmed = window.confirm(`Delete the ${department.name} department?`);
    if (!confirmed) {
      return;
    }

    this.departmentService.deleteDepartment(department.id).subscribe({
      next: () => {
        this.complaintService.unassignDepartment(department.id);
        if (this.editingDepartmentId === department.id) {
          this.cancelDepartmentEdit();
        }
        this.showDepartmentMessage(`${department.name} was deleted successfully.`, 'success');
      },
      error: (error: HttpErrorResponse) => {
        this.showDepartmentMessage(
          error.status === 0
            ? 'Unable to connect to the server.'
            : error.error?.message || `${department.name} could not be deleted.`,
          'error',
        );
      },
    });
  }

  private showDepartmentMessage(message: string, type: 'success' | 'error'): void {
    this.departmentMessage = message;
    this.departmentMessageType = type;
  }
}
