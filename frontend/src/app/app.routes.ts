import { Routes } from '@angular/router';

import { authGuard } from './core/auth.guard';
import { AppointmentsPage } from './pages/appointments/appointments.page';
import { ConsultationPage } from './pages/consultation/consultation.page';
import { DashboardPage } from './pages/dashboard/dashboard.page';
import { LoginPage } from './pages/login/login.page';
import { PatientRecordPage } from './pages/patient-record/patient-record.page';
import { PatientsPage } from './pages/patients/patients.page';
import { ReportsPage } from './pages/reports/reports.page';

export const routes: Routes = [
  { path: 'login', component: LoginPage, title: 'Sign in' },
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  { path: 'dashboard', component: DashboardPage, title: 'Dashboard', canActivate: [authGuard] },
  { path: 'patients', component: PatientsPage, title: 'Patients', canActivate: [authGuard] },
  { path: 'patients/:id', component: PatientRecordPage, title: 'Patient record', canActivate: [authGuard] },
  { path: 'appointments', component: AppointmentsPage, title: 'Appointments', canActivate: [authGuard] },
  { path: 'consultation', component: ConsultationPage, title: 'Consultation', canActivate: [authGuard] },
  { path: 'reports', component: ReportsPage, title: 'Reports', canActivate: [authGuard] },
  { path: '**', redirectTo: 'dashboard' },
];
