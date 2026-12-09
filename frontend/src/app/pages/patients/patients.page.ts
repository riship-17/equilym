import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';

import { extractErrorMessage } from '../../core/error.util';
import { Patient, PatientRequest } from '../../core/models';
import { PatientService } from '../../core/services/patient.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-patients',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './patients.page.html',
})
export class PatientsPage {

  private readonly patientService = inject(PatientService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  // Mirrors the backend Bean Validation rules so the user sees errors before submitting.
  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100),
      Validators.pattern(/^[A-Za-z .'-]+$/)]],
    gender: ['', Validators.required],
    age: [null as number | null, [Validators.required, Validators.min(0), Validators.max(120)]],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
  });

  readonly searchControl = this.fb.nonNullable.control('');

  readonly patients = signal<Patient[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);

  readonly isEmpty = computed(() => !this.loading() && this.patients().length === 0);

  constructor() {
    this.load('');
    this.searchControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(term => this.load(term));
  }

  private load(term: string): void {
    this.loading.set(true);
    this.patientService.search(term.trim()).subscribe({
      next: list => {
        this.patients.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.toast.error(extractErrorMessage(err));
      },
    });
  }

  protected showError(field: string): string | null {
    const control = this.form.get(field);
    if (!control || !control.touched || control.valid) {
      return null;
    }
    const errors = control.errors ?? {};
    if (errors['required']) {
      return 'This field is required';
    }
    if (field === 'phone' && errors['pattern']) {
      return 'Phone must be a valid 10-digit Indian mobile number';
    }
    if (field === 'name' && errors['pattern']) {
      return 'Only letters, spaces, dots, apostrophes and hyphens';
    }
    if (errors['minlength']) {
      return 'At least 2 characters';
    }
    if (errors['maxlength']) {
      return 'At most 100 characters';
    }
    if (errors['min'] || errors['max']) {
      return 'Age must be between 0 and 120';
    }
    return 'Invalid value';
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const body: PatientRequest = {
      name: value.name.trim(),
      gender: value.gender as PatientRequest['gender'],
      age: Number(value.age),
      phone: value.phone.trim(),
    };

    this.saving.set(true);
    this.patientService.register(body).subscribe({
      next: patient => {
        this.saving.set(false);
        this.toast.success(`${patient.name} registered`);
        this.form.reset({ name: '', gender: '', age: null, phone: '' });
        this.load(this.searchControl.value.trim());
      },
      error: err => {
        this.saving.set(false);
        this.toast.error(extractErrorMessage(err));
      },
    });
  }
}
