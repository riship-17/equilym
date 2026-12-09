import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE } from '../api.config';
import { DailyReport, DashboardSummary, DoctorWorkload } from '../models.auth';

@Injectable({ providedIn: 'root' })
export class DashboardService {

  private readonly http = inject(HttpClient);

  summary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${API_BASE}/dashboard/summary`);
  }

  dailyReport(date: string): Observable<DailyReport> {
    return this.http.get<DailyReport>(`${API_BASE}/reports/daily`, { params: { date } });
  }

  doctorWorkload(from: string, to: string): Observable<DoctorWorkload> {
    return this.http.get<DoctorWorkload>(`${API_BASE}/reports/doctor-workload`, { params: { from, to } });
  }
}
