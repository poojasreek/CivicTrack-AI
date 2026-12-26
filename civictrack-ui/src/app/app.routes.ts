import { Routes } from '@angular/router';
import { roleGuard } from './guards/role.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./components/login/login').then((module) => module.Login),
  },
  {
    path: 'citizen-dashboard',
    loadComponent: () => import('./components/dashboard/dashboard').then((module) => module.Dashboard),
    canActivate: [roleGuard('Citizen')],
  },
  {
    path: 'submit-complaint',
    loadComponent: () =>
      import('./components/submit-complaint/submit-complaint').then((module) => module.SubmitComplaint),
    canActivate: [roleGuard('Citizen')],
  },
  {
    path: 'complaints',
    loadComponent: () =>
      import('./components/complaint-list/complaint-list').then((module) => module.ComplaintList),
    canActivate: [roleGuard('Citizen')],
  },
  {
    path: 'admin-dashboard',
    loadComponent: () =>
      import('./components/admin-dashboard/admin-dashboard').then((module) => module.AdminDashboard),
    canActivate: [roleGuard('Admin')],
  },
  { path: 'dashboard', redirectTo: 'citizen-dashboard', pathMatch: 'full' },
  { path: 'admin', redirectTo: 'admin-dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'login' },
];
