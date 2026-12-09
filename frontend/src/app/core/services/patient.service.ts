import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE } from '../api.config';
import { Patient, PatientRequest } from '../models';

@Injectable({ providedIn: 'root' })
export class PatientService {

  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/patients`;

  register(body: PatientRequest): Observable<Patient> {
    return this.http.post<Patient>(this.url, body);
  }

  search(term: string): Observable<Patient[]> {
    const params: Record<string, string> = term ? { search: term } : {};
    return this.http.get<Patient[]>(this.url, { params });
  }

  findById(id: number): Observable<Patient> {
    return this.http.get<Patient>(`${this.url}/${id}`);
  }
}
