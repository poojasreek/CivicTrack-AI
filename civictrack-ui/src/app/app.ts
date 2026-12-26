import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './services/auth.service';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);
  readonly isLoginPage = signal(true);

  constructor() {
    this.isLoginPage.set(this.router.url === '/login' || this.router.url === '/');
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.isLoginPage.set(event.urlAfterRedirects === '/login'));
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigateByUrl('/login');
  }

  scrollToAdminSection(sectionId: 'manage-status' | 'manage-departments'): void {
    void this.router.navigate(['/admin-dashboard'], { fragment: sectionId }).then(() => {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    });
  }
}
