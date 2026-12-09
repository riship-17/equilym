package com.opd.repository;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.opd.entity.Consultation;

public interface ConsultationRepository extends JpaRepository<Consultation, Long> {

    boolean existsByAppointmentId(Long appointmentId);

    @EntityGraph(attributePaths = {"appointment", "appointment.patient", "appointment.doctor"})
    List<Consultation> findByAppointmentPatientIdOrderByCompletedAtDesc(Long patientId);

    long countByAppointmentAppointmentDateBetween(java.time.LocalDate from, java.time.LocalDate to);
}
