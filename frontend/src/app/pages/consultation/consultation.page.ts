import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

import { extractErrorMessage } from '../../core/error.util';
import { Appointment, Consultation, Patient } from '../../core/models';
import { AppointmentService } from '../../core/services/appointment.service';
import { ConsultationService } from '../../core/services/consultation.service';
import { PatientService } from '../../core/services/patient.service';
import { ToastService } from '../../core/services/toast.service';
import { ActivatedRoute } from '@angular/router';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';

function toIsoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

@Component({
  selector: 'app-consultation',
  imports: [ReactiveFormsModule, StatusBadgeComponent],
  templateUrl: './consultation.page.html',
})
export class ConsultationPage {

  private readonly appointmentService = inject(AppointmentService);
  private readonly consultationService = inject(ConsultationService);
  private readonly patientService = inject(PatientService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  /** Today's appointments that can still be consulted, plus any extra one loaded by id. */
  readonly openAppointments = signal<Appointment[]>([]);
  readonly patients = signal<Patient[]>([]);
  readonly history = signal<Consultation[]>([]);
  readonly selectedId = signal<number | null>(null);
  readonly historyPatientId = signal<number | null>(null);

  /**
   * The two dropdowns are reactive controls, not [value] bindings: their options arrive
   * asynchronously, and a plain [value] is applied before the options exist, so the select
   * would render blank even though an appointment was pre-selected from the query string.
   */
  readonly appointmentControl = this.fb.control<number | null>(null);
  readonly historyControl = this.fb.control<number | null>(null);
  readonly saving = signal(false);
  readonly loadingHistory = signal(false);

  readonly selected = computed(() =>
    this.openAppointments().find(a => a.id === this.selectedId()) ?? null);

  readonly form = this.fb.nonNullable.group({
    temperature: [null as number | null, [Validators.required, Validators.min(34), Validators.max(43)]],
    pulse: [null as number | null, [Validators.required, Validators.min(30), Validators.max(220)]],
    bloodPressure: ['', Validators.pattern(/^\d{2,3}\/\d{2,3}$/)],
    notes: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]],
  });

  readonly notesLength = signal(0);

  constructor() {
    this.form.controls.notes.valueChanges.subscribe(value => this.notesLength.set(value.length));

    this.appointmentControl.valueChanges.subscribe(id => {
      this.selectedId.set(id);
      this.form.reset({ temperature: null, pulse: null, bloodPressure: '', notes: '' });
      this.notesLength.set(0);
    });

    this.historyControl.valueChanges.subscribe(id => this.selectHistoryPatient(id));

    this.loadOpenAppointments();

    this.patientService.search('').subscribe({
      next: list => {
        this.patients.set(list);
        const requested = Number(this.route.snapshot.queryParamMap.get('patientId'));
        if (requested && list.some(p => p.id === requested)) {
          this.historyControl.setValue(requested);
        }
      },
      error: err => this.toast.error(extractErrorMessage(err)),
    });
  }

  private loadOpenAppointments(): void {
    this.appointmentService.findByDate(toIsoDate(new Date())).subscribe({
      next: list => {
        const open = list.filter(a => a.status === 'BOOKED' || a.status === 'IN_PROGRESS');
        this.openAppointments.set(open);

        const requested = Number(this.route.snapshot.queryParamMap.get('appointmentId'));
        if (!requested) {
          return;
        }
        if (open.some(a => a.id === requested)) {
          this.appointmentControl.setValue(requested);
        } else {
          // Not in today's open list (another date, or already completed) — fetch it directly.
          this.appointmentService.findById(requested).subscribe({
            next: appointment => {
              this.openAppointments.update(current => [...current, appointment]);
              this.appointmentControl.setValue(appointment.id);
            },
            error: err => this.toast.error(extractErrorMessage(err)),
          });
        }
      },
      error: err => this.toast.error(extractErrorMessage(err)),
    });
  }

  protected selectHistoryPatient(patientId: number | null): void {
    this.historyPatientId.set(patientId);
    if (!patientId) {
      this.history.set([]);
      return;
    }
    this.loadingHistory.set(true);
    this.consultationService.findByPatient(patientId).subscribe({
      next: list => {
        this.history.set(list);
        this.loadingHistory.set(false);
      },
      error: err => {
        this.loadingHistory.set(false);
        this.history.set([]);
        this.toast.error(extractErrorMessage(err));
      },
    });
  }

  protected start(): void {
    const appointment = this.selected();
    if (!appointment) {
      return;
    }
    this.appointmentService.start(appointment.id).subscribe({
      next: updated => {
        this.toast.success(`Consultation started for ${updated.patientName}`);
        this.openAppointments.update(list => list.map(a => (a.id === updated.id ? updated : a)));
        this.selectedId.set(updated.id);
      },
      error: err => this.toast.error(extractErrorMessage(err)),
    });
  }

  protected complete(): void {
    const appointment = this.selected();
    if (!appointment || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (!confirm(`Complete consultation for ${appointment.patientName}? It cannot be edited afterwards.`)) {
      return;
    }

    const value = this.form.getRawValue();
    this.saving.set(true);
    this.consultationService.complete({
      appointmentId: appointment.id,
      temperature: Number(value.temperature),
      pulse: Number(value.pulse),
      bloodPressure: value.bloodPressure.trim() || null,
      notes: value.notes.trim(),
    }).subscribe({
      next: consultation => {
        this.saving.set(false);
        this.toast.success(`Consultation completed for ${consultation.patientName}`);
        this.form.reset({ temperature: null, pulse: null, bloodPressure: '', notes: '' });
        this.notesLength.set(0);
        this.appointmentControl.setValue(null);
        this.loadOpenAppointments();
        if (this.historyPatientId() === consultation.patientId) {
          this.selectHistoryPatient(consultation.patientId);
        }
      },
      error: err => {
        this.saving.set(false);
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
    if (field === 'temperature') {
      return 'Temperature must be between 34.0 and 43.0 °C';
    }
    if (field === 'pulse') {
      return 'Pulse must be between 30 and 220 bpm';
    }
    if (field === 'bloodPressure') {
      return 'Blood pressure must look like 120/80';
    }
    if (field === 'notes') {
      return 'Notes must be between 5 and 1000 characters';
    }
    return 'Invalid value';
  }
}
