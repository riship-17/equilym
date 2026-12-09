import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE } from '../api.config';
import { Doctor } from '../models';

@Injectable({ providedIn: 'root' })
export class DoctorService {

  private readonly http = inject(HttpClient);
  private readonly url = `${API_BASE}/doctors`;

  findAll(): Observable<Doctor[]> {
    return this.http.get<Doctor[]>(this.url);
  }
}
