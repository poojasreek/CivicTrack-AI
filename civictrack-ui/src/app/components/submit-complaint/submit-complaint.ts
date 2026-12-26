import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ComplaintCategory,
  ComplaintSeverity,
  ComplaintService,
} from '../../services/complaint.service';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-submit-complaint',
  styleUrl: './submit-complaint.css',
  templateUrl: './submit-complaint.html',
})
export class SubmitComplaint {
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly complaintService = inject(ComplaintService);

  submitted = false;
  success = false;

  readonly categories: ComplaintCategory[] = [
    'Roads & Infrastructure',
    'Water Supply',
    'Sanitation',
    'Street Lighting',
    'Public Safety',
    'Other',
  ];
  readonly severities: ComplaintSeverity[] = ['Low', 'Medium', 'High', 'Critical'];

  readonly complaintForm = this.formBuilder.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(5)]],
    category: ['Roads & Infrastructure', Validators.required],
    severity: ['Medium', Validators.required],
    location: ['', Validators.required],
    description: ['', [Validators.required, Validators.minLength(20)]],
  });

  submit(): void {
    this.submitted = true;
    if (this.complaintForm.invalid) {
      return;
    }
    const value = this.complaintForm.getRawValue();
    this.complaintService.addComplaint({
      title: value.title,
      category: value.category as ComplaintCategory,
      severity: value.severity as ComplaintSeverity,
      location: value.location,
      description: value.description,
      citizenName: 'Anita Sharma',
    });
    this.success = true;
    window.setTimeout(() => void this.router.navigateByUrl('/complaints'), 700);
  }
}
