import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ComplaintService, ComplaintStatus } from '../../services/complaint.service';
import { DepartmentService } from '../../services/department.service';

@Component({
  imports: [FormsModule],
  selector: 'app-complaint-list',
  styleUrl: './complaint-list.css',
  templateUrl: './complaint-list.html',
})
export class ComplaintList {
  readonly complaintService = inject(ComplaintService);
  private readonly departmentService = inject(DepartmentService);
  readonly search = signal('');
  readonly statusFilter = signal<ComplaintStatus | 'All'>('All');
  readonly statuses: Array<ComplaintStatus | 'All'> = [
    'All',
    'Submitted',
    'Under Review',
    'Assigned',
    'In Progress',
    'Resolved',
    'Rejected',
  ];

  constructor() {
    this.complaintService.loadComplaints().subscribe();
  }

  getDepartmentName(departmentId?: number): string {
    return this.departmentService.departments().find((department) => department.id === departmentId)?.name ?? 'Unassigned';
  }

  readonly filteredComplaints = computed(() => {
    const query = this.search().trim().toLowerCase();
    const status = this.statusFilter();
    return this.complaintService.complaints().filter((complaint) => {
      const matchesStatus = status === 'All' || complaint.status === status;
      const matchesSearch =
        !query ||
        complaint.title.toLowerCase().includes(query) ||
        complaint.id.toLowerCase().includes(query) ||
        complaint.location.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  });
}
