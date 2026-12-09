package com.opd.dto;

public record DoctorLoadRow(
        Long doctorId,
        String doctorName,
        String specialization,
        long total,
        long completed,
        long cancelled
) {
}
