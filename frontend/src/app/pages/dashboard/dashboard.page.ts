import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { extractErrorMessage } from '../../core/error.util';
import { Appointment } from '../../core/models';
import { DashboardSummary } from '../../core/models.auth';
import { AppointmentService } from '../../core/services/appointment.service';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { ToastService } from '../../core/services/toast.service';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';

function toIsoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, StatusBadgeComponent],
  templateUrl: './dashboard.page.html',
})
export class DashboardPage {

  private readonly dashboard = inject(DashboardService);
  private readonly appointments = inject(AppointmentService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly today = signal<Appointment[]>([]);
  readonly loading = signal(true);
  readonly user = this.auth.user;

  constructor() {
    this.dashboard.summary().subscribe({
      next: s => {
        this.summary.set(s);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.toast.error(extractErrorMessage(err));
      },
    });

    this.appointments.findByDate(toIsoDate(new Date())).subscribe({
      next: list => this.today.set(list),
      error: () => this.today.set([]),
    });
  }

  protected get nextUp(): Appointment[] {
    return this.today().filter(a => a.status === 'BOOKED' || a.status === 'IN_PROGRESS').slice(0, 5);
  }
}
