package com.opd.dto;

import java.time.LocalDate;
import java.util.List;

public record DailyReportResponse(
        LocalDate date,
        long totalAppointments,
        long booked,
        long inProgress,
        long completed,
        long cancelled,
        long consultations,
        List<DoctorLoadRow> byDoctor
) {
}
