package com.opd.service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.opd.dto.DailyReportResponse;
import com.opd.dto.DoctorLoadRow;
import com.opd.dto.DoctorWorkloadResponse;
import com.opd.entity.Appointment;
import com.opd.entity.AppointmentStatus;
import com.opd.repository.AppointmentRepository;
import com.opd.repository.ConsultationRepository;

@Service
public class ReportService {

    private final AppointmentRepository appointmentRepository;
    private final ConsultationRepository consultationRepository;

    public ReportService(AppointmentRepository appointmentRepository,
                         ConsultationRepository consultationRepository) {
        this.appointmentRepository = appointmentRepository;
        this.consultationRepository = consultationRepository;
    }

    @Transactional(readOnly = true)
    public DailyReportResponse daily(LocalDate date) {
        LocalDate day = date != null ? date : LocalDate.now();
        List<Appointment> appointments = appointmentRepository.findByAppointmentDateBetween(day, day);
        return new DailyReportResponse(
                day,
                appointments.size(),
                countStatus(appointments, AppointmentStatus.BOOKED),
                countStatus(appointments, AppointmentStatus.IN_PROGRESS),
                countStatus(appointments, AppointmentStatus.COMPLETED),
                countStatus(appointments, AppointmentStatus.CANCELLED),
                consultationRepository.countByAppointmentAppointmentDateBetween(day, day),
                doctorRows(appointments));
    }

    @Transactional(readOnly = true)
    public DoctorWorkloadResponse doctorWorkload(LocalDate from, LocalDate to) {
        LocalDate end = to != null ? to : LocalDate.now();
        LocalDate start = from != null ? from : end.minusDays(7);
        List<Appointment> appointments = appointmentRepository.findByAppointmentDateBetween(start, end);
        return new DoctorWorkloadResponse(
                start,
                end,
                appointments.size(),
                consultationRepository.countByAppointmentAppointmentDateBetween(start, end),
                doctorRows(appointments));
    }

    private long countStatus(List<Appointment> appointments, AppointmentStatus status) {
        return appointments.stream().filter(a -> a.getStatus() == status).count();
    }

    private List<DoctorLoadRow> doctorRows(List<Appointment> appointments) {
        Map<Long, List<Appointment>> byDoctor = new LinkedHashMap<>();
        for (Appointment appointment : appointments) {
            byDoctor.computeIfAbsent(appointment.getDoctor().getId(), id -> new java.util.ArrayList<>())
                    .add(appointment);
        }
        return byDoctor.values().stream()
                .map(list -> new DoctorLoadRow(
                        list.get(0).getDoctor().getId(),
                        list.get(0).getDoctor().getName(),
                        list.get(0).getDoctor().getSpecialization(),
                        list.size(),
                        countStatus(list, AppointmentStatus.COMPLETED),
                        countStatus(list, AppointmentStatus.CANCELLED)))
                .sorted(Comparator.comparingLong(DoctorLoadRow::total).reversed()
                        .thenComparing(DoctorLoadRow::doctorName))
                .toList();
    }
}
