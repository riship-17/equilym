package com.opd.dto;

import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import jakarta.validation.constraints.NotNull;

public record AppointmentRequest(

        @NotNull(message = "Patient is required")
        Long patientId,

        @NotNull(message = "Doctor is required")
        Long doctorId,

        @NotNull(message = "Appointment date is required")
        @JsonFormat(pattern = "yyyy-MM-dd")
        LocalDate appointmentDate,

        @NotNull(message = "Appointment time is required")
        @JsonFormat(pattern = "HH:mm")
        LocalTime appointmentTime
) {
}
