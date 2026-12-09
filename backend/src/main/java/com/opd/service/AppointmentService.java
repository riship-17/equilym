package com.opd.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.opd.config.OpdHoursProperties;
import com.opd.dto.AppointmentRequest;
import com.opd.dto.AppointmentResponse;
import com.opd.entity.Appointment;
import com.opd.entity.AppointmentStatus;
import com.opd.entity.Doctor;
import com.opd.entity.Patient;
import com.opd.exception.ConflictException;
import com.opd.exception.BadRequestException;
import com.opd.exception.ResourceNotFoundException;
import com.opd.repository.AppointmentRepository;

@Service
public class AppointmentService {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");
    private static final int MAX_DAYS_AHEAD = 30;

    private final AppointmentRepository appointmentRepository;
    private final PatientService patientService;
    private final DoctorService doctorService;
    private final OpdHoursProperties opdHours;

    public AppointmentService(AppointmentRepository appointmentRepository,
                              PatientService patientService,
                              DoctorService doctorService,
                              OpdHoursProperties opdHours) {
        this.appointmentRepository = appointmentRepository;
        this.patientService = patientService;
        this.doctorService = doctorService;
        this.opdHours = opdHours;
    }

    @Transactional
    public AppointmentResponse book(AppointmentRequest request) {
        // 1 + 2: both sides of the appointment must exist.
        Patient patient = patientService.getPatientOrThrow(request.patientId());
        Doctor doctor = doctorService.getDoctorOrThrow(request.doctorId());

        LocalDate date = request.appointmentDate();
        LocalTime time = request.appointmentTime().withSecond(0).withNano(0);

        // 3: no appointments in the past.
        if (LocalDateTime.of(date, time).isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Appointment date and time cannot be in the past");
        }
        // 4: booking window.
        if (date.isAfter(LocalDate.now().plusDays(MAX_DAYS_AHEAD))) {
            throw new BadRequestException("Appointments can be booked at most " + MAX_DAYS_AHEAD + " days ahead");
        }
        // 5: valid slot inside OPD hours.
        validateSlot(time);

        // 6: the doctor is not already busy in this slot.
        if (appointmentRepository.existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusNot(
                doctor.getId(), date, time, AppointmentStatus.CANCELLED)) {
            throw new ConflictException(doctor.getName() + " already has an appointment on "
                    + date + " at " + time.format(TIME));
        }
        // 7: the patient is not already booked in this slot.
        if (appointmentRepository.existsByPatientIdAndAppointmentDateAndAppointmentTimeAndStatusNot(
                patient.getId(), date, time, AppointmentStatus.CANCELLED)) {
            throw new ConflictException(patient.getName() + " already has an appointment on "
                    + date + " at " + time.format(TIME));
        }

        Appointment appointment = new Appointment(patient, doctor, date, time);
        return toResponse(appointmentRepository.save(appointment));
    }

    private void validateSlot(LocalTime time) {
        int slotMinutes = opdHours.getSlotMinutes();
        LocalTime start = opdHours.getStart();
        LocalTime lastSlot = opdHours.getEnd().minusMinutes(slotMinutes);

        if (time.getMinute() % slotMinutes != 0) {
            throw new BadRequestException("Appointment time must start on a " + slotMinutes + "-minute slot");
        }
        if (time.isBefore(start) || time.isAfter(lastSlot)) {
            throw new BadRequestException("Appointment time must be between "
                    + start.format(TIME) + " and " + lastSlot.format(TIME));
        }
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> findByDate(LocalDate date) {
        LocalDate target = (date == null) ? LocalDate.now() : date;
        return appointmentRepository.findByAppointmentDateOrderByAppointmentTimeAsc(target).stream()
                .map(AppointmentService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AppointmentResponse findById(Long id) {
        return toResponse(getWithDetailsOrThrow(id));
    }

    @Transactional
    public AppointmentResponse start(Long id) {
        Appointment appointment = getWithDetailsOrThrow(id);
        if (appointment.getStatus() != AppointmentStatus.BOOKED) {
            throw new ConflictException("Only a BOOKED appointment can be started (current status: "
                    + appointment.getStatus() + ")");
        }
        appointment.setStatus(AppointmentStatus.IN_PROGRESS);
        return toResponse(appointment);
    }

    @Transactional
    public AppointmentResponse cancel(Long id) {
        Appointment appointment = getWithDetailsOrThrow(id);
        if (appointment.getStatus() != AppointmentStatus.BOOKED
                && appointment.getStatus() != AppointmentStatus.IN_PROGRESS) {
            throw new ConflictException("Only a BOOKED or IN_PROGRESS appointment can be cancelled "
                    + "(current status: " + appointment.getStatus() + ")");
        }
        appointment.setStatus(AppointmentStatus.CANCELLED);
        return toResponse(appointment);
    }

    private Appointment getWithDetailsOrThrow(Long id) {
        return appointmentRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment " + id + " not found"));
    }

    static AppointmentResponse toResponse(Appointment appointment) {
        Patient patient = appointment.getPatient();
        Doctor doctor = appointment.getDoctor();
        return new AppointmentResponse(
                appointment.getId(),
                patient.getId(),
                patient.getName(),
                patient.getPhone(),
                doctor.getId(),
                doctor.getName(),
                doctor.getSpecialization(),
                appointment.getAppointmentDate(),
                appointment.getAppointmentTime(),
                appointment.getStatus());
    }
}
