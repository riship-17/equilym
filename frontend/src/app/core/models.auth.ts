export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  displayName: string;
  role: string;
}

export interface DashboardSummary {
  totalPatients: number;
  todayAppointments: number;
  bookedToday: number;
  inProgressToday: number;
  completedToday: number;
  totalDoctors: number;
}

export interface DoctorLoadRow {
  doctorId: number;
  doctorName: string;
  specialization: string;
  total: number;
  completed: number;
  cancelled: number;
}

export interface DailyReport {
  date: string;
  totalAppointments: number;
  booked: number;
  inProgress: number;
  completed: number;
  cancelled: number;
  consultations: number;
  byDoctor: DoctorLoadRow[];
}

export interface DoctorWorkload {
  from: string;
  to: string;
  totalAppointments: number;
  totalConsultations: number;
  rows: DoctorLoadRow[];
}
