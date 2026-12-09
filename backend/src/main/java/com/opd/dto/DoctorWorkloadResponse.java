package com.opd.dto;

import java.time.LocalDate;
import java.util.List;

public record DoctorWorkloadResponse(
        LocalDate from,
        LocalDate to,
        long totalAppointments,
        long totalConsultations,
        List<DoctorLoadRow> rows
) {
}
