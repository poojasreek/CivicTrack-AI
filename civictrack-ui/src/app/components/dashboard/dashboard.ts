import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ComplaintService } from '../../services/complaint.service';

@Component({
  imports: [RouterLink],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  readonly complaintService = inject(ComplaintService);
  readonly complaints = this.complaintService.complaints;
  readonly recent = computed(() => this.complaints().slice(0, 4));
  readonly resolvedCount = computed(() => this.complaints().filter((item) => item.status === 'Resolved').length);
  readonly activeCount = computed(() => this.complaints().filter((item) => item.status !== 'Resolved' && item.status !== 'Rejected').length);
  readonly criticalCount = computed(() => this.complaints().filter((item) => item.severity === 'Critical').length);
}
