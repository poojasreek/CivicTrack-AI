import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ComplaintCategory,
  ComplaintSeverity,
  ComplaintService,
} from '../../services/complaint.service';
import { HttpErrorResponse } from '@angular/common/http';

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
  errorMessage = '';
  isSubmitting = false;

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
    this.isSubmitting = true;
    this.errorMessage = '';
    this.complaintService.addComplaint({
      title: value.title,
      category: value.category as ComplaintCategory,
      severity: value.severity as ComplaintSeverity,
      location: value.location,
      description: value.description,
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.success = true;
        window.setTimeout(() => void this.router.navigateByUrl('/complaints'), 700);
      },
      error: (error: HttpErrorResponse) => {
        this.isSubmitting = false;
        this.errorMessage =
          error.status === 0
            ? 'Unable to connect to the server.'
            : error.error?.message || 'Unable to submit the complaint.';
      },
    });
  }
}
