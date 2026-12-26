import { Injectable, signal } from '@angular/core';

export interface Department {
  id: number;
  name: string;
  description: string;
  contactEmail: string;
}

@Injectable({ providedIn: 'root' })
export class DepartmentService {
  private readonly storageKey = 'civictrack-departments';

  readonly departments = signal<Department[]>(this.restoreDepartments());

  addDepartment(name: string, description: string, contactEmail: string): Department | null {
    const cleanName = name.trim();
    const cleanDescription = description.trim();
    if (!cleanName || !cleanDescription || !this.isValidEmail(contactEmail)) {
      return null;
    }

    const department: Department = {
      id: this.getNextId(),
      name: cleanName,
      description: cleanDescription,
      contactEmail: contactEmail.trim().toLowerCase(),
    };
    this.departments.update((departments) => [...departments, department]);
    this.persist();
    return department;
  }

  updateDepartment(id: number, name: string, description: string, contactEmail: string): Department | null {
    const cleanName = name.trim();
    const cleanDescription = description.trim();
    if (!cleanName || !cleanDescription || !this.isValidEmail(contactEmail)) {
      return null;
    }

    let updatedDepartment: Department | null = null;
    this.departments.update((departments) =>
      departments.map((department) => {
        if (department.id !== id) {
          return department;
        }
        updatedDepartment = {
          ...department,
          name: cleanName,
          description: cleanDescription,
          contactEmail: contactEmail.trim().toLowerCase(),
        };
        return updatedDepartment;
      }),
    );
    if (updatedDepartment) {
      this.persist();
    }
    return updatedDepartment;
  }

  deleteDepartment(id: number): boolean {
    const exists = this.departments().some((department) => department.id === id);
    if (!exists) {
      return false;
    }
    this.departments.update((departments) => departments.filter((department) => department.id !== id));
    this.persist();
    return true;
  }

  private getNextId(): number {
    return this.departments().reduce((highest, department) => Math.max(highest, department.id), 0) + 1;
  }

  private restoreDepartments(): Department[] {
    const storedDepartments = localStorage.getItem(this.storageKey);
    if (storedDepartments) {
      try {
        const departments = JSON.parse(storedDepartments) as Department[];
        return departments.map((department, index) => ({
          ...department,
          id: department.id ?? index + 1,
          contactEmail: department.contactEmail ?? 'department@civictrack.ai',
        }));
      } catch {
        localStorage.removeItem(this.storageKey);
      }
    }

    return [
      { id: 1, name: 'Public Works', description: 'Roads, infrastructure and public facilities.', contactEmail: 'publicworks@civictrack.ai' },
      { id: 2, name: 'Water Department', description: 'Water supply, pipelines and leak response.', contactEmail: 'water@civictrack.ai' },
      { id: 3, name: 'Sanitation', description: 'Waste collection and community sanitation.', contactEmail: 'sanitation@civictrack.ai' },
      { id: 4, name: 'Electrical Services', description: 'Street lighting and electrical safety.', contactEmail: 'electrical@civictrack.ai' },
    ];
  }

  private persist(): void {
    localStorage.setItem(this.storageKey, JSON.stringify(this.departments()));
  }

  private isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }
}
