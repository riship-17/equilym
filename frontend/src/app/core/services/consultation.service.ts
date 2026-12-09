import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE } from '../api.config';
import { Consultation, ConsultationRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class ConsultationService {

  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/consultations`;

  complete(body: ConsultationRequest): Observable<Consultation> {
    return this.http.post<Consultation>(this.url, body);
  }

  findByPatient(patientId: number): Observable<Consultation[]> {
    return this.http.get<Consultation[]>(`${this.url}/patient/${patientId}`);
  }
}
