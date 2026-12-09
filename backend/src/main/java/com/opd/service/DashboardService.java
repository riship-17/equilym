package com.opd.service;

import java.time.LocalDate;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.opd.dto.DashboardResponse;
import com.opd.entity.AppointmentStatus;
import com.opd.repository.AppointmentRepository;
import com.opd.repository.DoctorRepository;
import com.opd.repository.PatientRepository;

@Service
public class DashboardService {

    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;

    public DashboardService(PatientRepository patientRepository, DoctorRepository doctorRepository,
                            AppointmentRepository appointmentRepository) {
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.appointmentRepository = appointmentRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse summary() {
        LocalDate today = LocalDate.now();
        return new DashboardResponse(
                patientRepository.count(),
                appointmentRepository.countByAppointmentDate(today),
                appointmentRepository.countByAppointmentDateAndStatus(today, AppointmentStatus.BOOKED),
                appointmentRepository.countByAppointmentDateAndStatus(today, AppointmentStatus.IN_PROGRESS),
                appointmentRepository.countByAppointmentDateAndStatus(today, AppointmentStatus.COMPLETED),
                doctorRepository.count());
    }
}
