import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';

import { extractErrorMessage } from '../../core/error.util';
import { DailyReport, DoctorWorkload } from '../../core/models.auth';
import { DashboardService } from '../../core/services/dashboard.service';
import { ToastService } from '../../core/services/toast.service';

function toIsoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

@Component({
  selector: 'app-reports',
  imports: [ReactiveFormsModule],
  templateUrl: './reports.page.html',
})
export class ReportsPage {

  private readonly reports = inject(DashboardService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly today = toIsoDate(new Date());
  readonly weekAgo = toIsoDate(new Date(Date.now() - 7 * 24 * 60 * 60 * 1000));

  readonly dateControl = this.fb.nonNullable.control(this.today);
  readonly fromControl = this.fb.nonNullable.control(this.weekAgo);
  readonly toControl = this.fb.nonNullable.control(this.today);

  readonly daily = signal<DailyReport | null>(null);
  readonly workload = signal<DoctorWorkload | null>(null);
  readonly loadingDaily = signal(true);
  readonly loadingWorkload = signal(true);

  constructor() {
    this.loadDaily(this.today);
    this.loadWorkload(this.weekAgo, this.today);

    this.dateControl.valueChanges.subscribe(date => this.loadDaily(date));
    this.fromControl.valueChanges.subscribe(from => this.loadWorkload(from, this.toControl.value));
    this.toControl.valueChanges.subscribe(to => this.loadWorkload(this.fromControl.value, to));
  }

  private loadDaily(date: string): void {
    if (!date) {
      return;
    }
    this.loadingDaily.set(true);
    this.reports.dailyReport(date).subscribe({
      next: r => {
        this.daily.set(r);
        this.loadingDaily.set(false);
      },
      error: err => {
        this.loadingDaily.set(false);
        this.toast.error(extractErrorMessage(err));
      },
    });
  }

  private loadWorkload(from: string, to: string): void {
    if (!from || !to) {
      return;
    }
    this.loadingWorkload.set(true);
    this.reports.doctorWorkload(from, to).subscribe({
      next: r => {
        this.workload.set(r);
        this.loadingWorkload.set(false);
      },
      error: err => {
        this.loadingWorkload.set(false);
        this.toast.error(extractErrorMessage(err));
      },
    });
  }

  protected print(): void {
    window.print();
  }
}
