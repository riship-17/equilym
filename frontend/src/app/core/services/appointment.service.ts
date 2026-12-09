import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE } from '../api.config';
import { Appointment, AppointmentRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class AppointmentService {

  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/appointments`;

  book(body: AppointmentRequest): Observable<Appointment> {
    return this.http.post<Appointment>(this.url, body);
  }

  findByDate(date: string): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(this.url, { params: { date } });
  }

  findById(id: number): Observable<Appointment> {
    return this.http.get<Appointment>(`${this.url}/${id}`);
  }

  start(id: number): Observable<Appointment> {
    return this.http.patch<Appointment>(`${this.url}/${id}/start`, {});
  }

  cancel(id: number): Observable<Appointment> {
    return this.http.patch<Appointment>(`${this.url}/${id}/cancel`, {});
  }
}
