export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type AppointmentStatus = 'BOOKED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface Patient {
  id: number;
  name: string;
  gender: Gender;
  age: number;
  phone: string;
}

export interface PatientRequest {
  name: string;
  gender: Gender;
  age: number;
  phone: string;
}

export interface Doctor {
  id: number;
  name: string;
  specialization: string;
}

export interface Appointment {
  id: number;
  patientId: number;
  patientName: string;
  patientPhone: string;
  doctorId: number;
  doctorName: string;
  specialization: string;
  appointmentDate: string;
  appointmentTime: string;
  status: AppointmentStatus;
}

export interface AppointmentRequest {
  patientId: number;
  doctorId: number;
  appointmentDate: string;
  appointmentTime: string;
}

export interface Consultation {
  id: number;
  appointmentId: number;
  appointmentDate: string;
  appointmentTime: string;
  patientId: number;
  patientName: string;
  doctorName: string;
  temperature: number;
  pulse: number;
  bloodPressure: string | null;
  notes: string;
  completedAt: string;
}

export interface ConsultationRequest {
  appointmentId: number;
  temperature: number;
  pulse: number;
  bloodPressure?: string | null;
  notes: string;
}

/** Shape of every error the backend returns. */
export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  fieldErrors?: Record<string, string>;
}
