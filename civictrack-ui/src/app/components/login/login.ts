import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, UserRole } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {
  private readonly router = inject(Router);
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  readonly loginForm = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    role: ['Citizen', Validators.required],
  });

  submitted = false;
  loginError = '';
  isSubmitting = false;

  submit(): void {
    this.submitted = true;
    if (this.loginForm.invalid) {
      return;
    }
    const role = this.loginForm.controls.role.value as UserRole;
    const { email, password } = this.loginForm.getRawValue();
    this.isSubmitting = true;
    this.loginError = '';
    this.authService.login(email, password, role).subscribe({
      next: (user) => {
        this.isSubmitting = false;
        const actualRole = user.role;
        void this.router.navigateByUrl(actualRole === 'Admin' ? '/admin-dashboard' : '/citizen-dashboard');
      },
      error: (error: HttpErrorResponse) => {
        this.isSubmitting = false;
        this.loginError =
          error.status === 0
            ? 'Unable to connect to the server. Check that the API is running.'
            : error.status === 401
              ? 'Invalid email, password, or role.'
              : error.error?.message || 'Login failed. Please try again.';
      },
    });
  }
}
