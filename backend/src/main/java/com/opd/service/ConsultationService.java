package com.opd.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.opd.dto.ConsultationRequest;
import com.opd.dto.ConsultationResponse;
import com.opd.entity.Appointment;
import com.opd.entity.AppointmentStatus;
import com.opd.entity.Consultation;
import com.opd.exception.ConflictException;
import com.opd.exception.ResourceNotFoundException;
import com.opd.repository.AppointmentRepository;
import com.opd.repository.ConsultationRepository;

@Service
public class ConsultationService {

    private final ConsultationRepository consultationRepository;
    private final AppointmentRepository appointmentRepository;
    private final PatientService patientService;

    public ConsultationService(ConsultationRepository consultationRepository,
                               AppointmentRepository appointmentRepository,
                               PatientService patientService) {
        this.consultationRepository = consultationRepository;
        this.appointmentRepository = appointmentRepository;
        this.patientService = patientService;
    }

    /**
     * Saves the summary and completes the appointment in one transaction:
     * both succeed or both roll back, so an appointment can never be COMPLETED without a summary.
     */
    @Transactional
    public ConsultationResponse complete(ConsultationRequest request) {
        Appointment appointment = appointmentRepository.findWithDetailsById(request.appointmentId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Appointment " + request.appointmentId() + " not found"));

        if (appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new ConflictException("Consultation already completed");
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ConflictException("A cancelled appointment cannot be consulted");
        }
        // Only IN_PROGRESS -> COMPLETED is a legal transition: the visit must be started first.
        if (appointment.getStatus() != AppointmentStatus.IN_PROGRESS) {
            throw new ConflictException("Appointment must be started before it can be completed "
                    + "(current status: " + appointment.getStatus() + ")");
        }
        // Application-level check; the unique constraint on appointment_id is the DB backstop.
        if (consultationRepository.existsByAppointmentId(appointment.getId())) {
            throw new ConflictException("Consultation already completed");
        }

        String bloodPressure = (request.bloodPressure() == null || request.bloodPressure().isBlank())
                ? null
                : request.bloodPressure().trim();

        Consultation consultation = new Consultation(
                appointment,
                request.temperature(),
                request.pulse(),
                bloodPressure,
                request.notes().trim());

        Consultation saved = consultationRepository.save(consultation);
        appointment.setStatus(AppointmentStatus.COMPLETED);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<ConsultationResponse> findByPatient(Long patientId) {
        patientService.getPatientOrThrow(patientId);
        return consultationRepository.findByAppointmentPatientIdOrderByCompletedAtDesc(patientId).stream()
                .map(ConsultationService::toResponse)
                .toList();
    }

    static ConsultationResponse toResponse(Consultation consultation) {
        Appointment appointment = consultation.getAppointment();
        return new ConsultationResponse(
                consultation.getId(),
                appointment.getId(),
                appointment.getAppointmentDate(),
                appointment.getAppointmentTime(),
                appointment.getPatient().getId(),
                appointment.getPatient().getName(),
                appointment.getDoctor().getName(),
                consultation.getTemperature(),
                consultation.getPulse(),
                consultation.getBloodPressure(),
                consultation.getNotes(),
                consultation.getCompletedAt());
    }
}
