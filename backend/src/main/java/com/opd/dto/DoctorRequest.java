package com.opd.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DoctorRequest(

        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
        String name,

        @NotBlank(message = "Specialization is required")
        @Size(min = 2, max = 100, message = "Specialization must be between 2 and 100 characters")
        String specialization
) {
}
