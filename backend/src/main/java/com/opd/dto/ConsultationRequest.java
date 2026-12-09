package com.opd.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ConsultationRequest(

        @NotNull(message = "Appointment is required")
        Long appointmentId,

        @NotNull(message = "Temperature is required")
        @DecimalMin(value = "34.0", message = "Temperature must be at least 34.0 C")
        @DecimalMax(value = "43.0", message = "Temperature must be at most 43.0 C")
        BigDecimal temperature,

        @NotNull(message = "Pulse is required")
        @Min(value = 30, message = "Pulse must be at least 30 bpm")
        @Max(value = 220, message = "Pulse must be at most 220 bpm")
        Integer pulse,

        @Pattern(regexp = "^\\d{2,3}/\\d{2,3}$", message = "Blood pressure must look like 120/80")
        String bloodPressure,

        @NotBlank(message = "Notes are required")
        @Size(min = 5, max = 1000, message = "Notes must be between 5 and 1000 characters")
        String notes
) {
}
