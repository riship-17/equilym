package com.opd.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonFormat;

public record ConsultationResponse(
        Long id,
        Long appointmentId,
        @JsonFormat(pattern = "yyyy-MM-dd") LocalDate appointmentDate,
        @JsonFormat(pattern = "HH:mm") LocalTime appointmentTime,
        Long patientId,
        String patientName,
        String doctorName,
        BigDecimal temperature,
        Integer pulse,
        String bloodPressure,
        String notes,
        LocalDateTime completedAt
) {
}
