import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, UserRole } from '../../services/auth.service';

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

  submit(): void {
    this.submitted = true;
    if (this.loginForm.invalid) {
      return;
    }
    const role = this.loginForm.controls.role.value as UserRole;
    const { email, password } = this.loginForm.getRawValue();
    if (!this.authService.login(email, password, role)) {
      this.loginError =
        role === 'Citizen'
          ? 'Invalid Citizen credentials. Use citizen@test.com / Citizen@123.'
          : 'Invalid Admin credentials. Use admin@test.com / Admin@123.';
      return;
    }

    this.loginError = '';
    void this.router.navigateByUrl(role === 'Admin' ? '/admin-dashboard' : '/citizen-dashboard');
  }
}
