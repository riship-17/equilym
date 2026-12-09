import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { OPD_END, OPD_START, SLOT_MINUTES } from '../../core/api.config';
import { extractErrorMessage } from '../../core/error.util';
import { Appointment, Doctor, Patient } from '../../core/models';
import { AppointmentService } from '../../core/services/appointment.service';
import { DoctorService } from '../../core/services/doctor.service';
import { PatientService } from '../../core/services/patient.service';
import { ToastService } from '../../core/services/toast.service';
import { StatusBadgeComponent } from '../../shared/status-badge/status-badge.component';

/** yyyy-MM-dd for a Date, in local time (toISOString would shift the day). */
function toIsoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

function toTime(minutes: number): string {
  const hh = `${Math.floor(minutes / 60)}`.padStart(2, '0');
  const mm = `${minutes % 60}`.padStart(2, '0');
  return `${hh}:${mm}`;
}

@Component({
  selector: 'app-appointments',
  imports: [ReactiveFormsModule, RouterLink, StatusBadgeComponent],
  templateUrl: './appointments.page.html',
})
export class AppointmentsPage {

  private readonly appointmentService = inject(AppointmentService);
  private readonly patientService = inject(PatientService);
  private readonly doctorService = inject(DoctorService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);

  readonly today = toIsoDate(new Date());
  readonly maxDate = toIsoDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));

  readonly form = this.fb.nonNullable.group({
    patientId: [null as number | null, Validators.required],
    doctorId: [null as number | null, Validators.required],
    appointmentDate: [this.today, Validators.required],
    appointmentTime: ['', Validators.required],
  });

  readonly filterControl = this.fb.nonNullable.control(this.today);

  readonly patients = signal<Patient[]>([]);
  readonly doctors = signal<Doctor[]>([]);
  readonly appointments = signal<Appointment[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly selectedDate = signal(this.today);

  // Hide slots that have already passed when the chosen date is today.
  readonly slots = computed(() => {
    const date = this.selectedBookingDate();
    const last = toMinutes(OPD_END) - SLOT_MINUTES;
    const now = new Date();
    const cutoff = date === this.today ? now.getHours() * 60 + now.getMinutes() : -1;

    const result: string[] = [];
    for (let m = toMinutes(OPD_START); m <= last; m += SLOT_MINUTES) {
      if (m > cutoff) {
        result.push(toTime(m));
      }
    }
    return result;
  });

  private readonly selectedBookingDate = signal(this.today);

  readonly total = computed(() => this.appointments().length);
  readonly booked = computed(() => this.countBy('BOOKED'));
  readonly inProgress = computed(() => this.countBy('IN_PROGRESS'));
  readonly completed = computed(() => this.countBy('COMPLETED'));

  private countBy(status: Appointment['status']): number {
    return this.appointments().filter(a => a.status === status).length;
  }

  constructor() {
    this.doctorService.findAll().subscribe({
      next: list => this.doctors.set(list),
      error: err => this.toast.error(extractErrorMessage(err)),
    });

    this.patientService.search('').subscribe({
      next: list => {
        this.patients.set(list);
        const requested = Number(this.route.snapshot.queryParamMap.get('patientId'));
        if (requested && list.some(p => p.id === requested)) {
          this.form.patchValue({ patientId: requested });
        }
      },
      error: err => this.toast.error(extractErrorMessage(err)),
    });

    this.form.controls.appointmentDate.valueChanges.subscribe(date => {
      this.selectedBookingDate.set(date);
      this.form.patchValue({ appointmentTime: '' }, { emitEvent: false });
    });

    this.filterControl.valueChanges.subscribe(date => this.load(date));
    this.load(this.today);
  }

  private load(date: string): void {
    if (!date) {
      return;
    }
    this.selectedDate.set(date);
    this.loading.set(true);
    this.appointmentService.findByDate(date).subscribe({
      next: list => {
        this.appointments.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.toast.error(extractErrorMessage(err));
      },
    });
  }

  protected book(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.appointmentService.book({
      patientId: Number(value.patientId),
      doctorId: Number(value.doctorId),
      appointmentDate: value.appointmentDate,
      appointmentTime: value.appointmentTime,
    }).subscribe({
      next: appointment => {
        this.saving.set(false);
        this.toast.success(`Booked ${appointment.patientName} with ${appointment.doctorName} at ${appointment.appointmentTime}`);
        this.form.patchValue({ appointmentTime: '' });
        this.filterControl.setValue(appointment.appointmentDate);
        this.load(appointment.appointmentDate);
      },
      error: err => {
        this.saving.set(false);
        this.toast.error(extractErrorMessage(err));
      },
    });
  }

  protected start(appointment: Appointment): void {
    this.appointmentService.start(appointment.id).subscribe({
      next: () => {
        this.toast.success(`Consultation started for ${appointment.patientName}`);
        this.load(this.selectedDate());
      },
      error: err => this.toast.error(extractErrorMessage(err)),
    });
  }

  protected cancel(appointment: Appointment): void {
    if (!confirm(`Cancel the appointment for ${appointment.patientName} at ${appointment.appointmentTime}?`)) {
      return;
    }
    this.appointmentService.cancel(appointment.id).subscribe({
      next: () => {
        this.toast.success('Appointment cancelled');
        this.load(this.selectedDate());
      },
      error: err => this.toast.error(extractErrorMessage(err)),
    });
  }
}
