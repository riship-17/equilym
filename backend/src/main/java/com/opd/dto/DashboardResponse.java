package com.opd.dto;

public record DashboardResponse(
        long totalPatients,
        long todayAppointments,
        long bookedToday,
        long inProgressToday,
        long completedToday,
        long totalDoctors
) {
}
