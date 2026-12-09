import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { extractErrorMessage } from '../../core/error.util';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.page.html',
})
export class LoginPage {

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  readonly busy = signal(false);
  readonly error = signal<string | null>(null);

  protected fill(username: string, password: string): void {
    this.form.setValue({ username, password });
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    this.error.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: user => {
        this.busy.set(false);
        this.toast.success(`Signed in as ${user.displayName}`);
        this.router.navigate(['/dashboard']);
      },
      error: err => {
        this.busy.set(false);
        this.error.set(extractErrorMessage(err));
      },
    });
  }
}
