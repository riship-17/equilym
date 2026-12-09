import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { extractErrorMessage } from '../../core/error.util';
import { Consultation, Patient } from '../../core/models';
import { ConsultationService } from '../../core/services/consultation.service';
import { PatientService } from '../../core/services/patient.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-patient-record',
  imports: [RouterLink],
  templateUrl: './patient-record.page.html',
})
export class PatientRecordPage {

  private readonly patients = inject(PatientService);
  private readonly consultations = inject(ConsultationService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);

  readonly patient = signal<Patient | null>(null);
  readonly visits = signal<Consultation[]>([]);
  readonly loading = signal(true);

  /** Medical record number, derived from the patient id so it reads like a real chart. */
  readonly mrn = computed(() => {
    const p = this.patient();
    return p ? `MRN-${String(p.id).padStart(6, '0')}` : '—';
  });

  readonly latest = computed(() => this.visits()[0] ?? null);

  readonly lastSeen = computed(() => {
    const v = this.latest();
    return v ? v.appointmentDate : null;
  });

  constructor() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.loading.set(false);
      return;
    }

    this.patients.findById(id).subscribe({
      next: p => this.patient.set(p),
      error: err => this.toast.error(extractErrorMessage(err)),
    });

    this.consultations.findByPatient(id).subscribe({
      next: list => {
        this.visits.set(list);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.toast.error(extractErrorMessage(err));
      },
    });
  }
}
