import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { API_BASE } from '../api.config';
import { LoginRequest, LoginResponse } from '../models.auth';

const STORAGE_KEY = 'opd.session';

/**
 * Demo-grade sign-in only. The backend hands back an opaque token that nothing
 * validates and no endpoint is protected, so this gates the UI, not the data.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly http = inject(HttpClient);
  private readonly session = signal<LoginResponse | null>(readStoredSession());

  readonly user = computed(() => this.session());
  readonly isLoggedIn = computed(() => this.session() !== null);

  login(body: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${API_BASE}/auth/login`, body).pipe(
      tap(res => {
        this.session.set(res);
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(res));
        } catch {
          // private browsing or blocked storage: the session simply ends on reload
        }
      }),
    );
  }

  logout(): void {
    this.session.set(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // nothing to clean up
    }
  }
}

function readStoredSession(): LoginResponse | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LoginResponse) : null;
  } catch {
    return null;
  }
}
