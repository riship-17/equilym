package com.opd.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "consultation")
public class Consultation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Unique: one appointment can be completed at most once. */
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "appointment_id", nullable = false, unique = true)
    private Appointment appointment;

    @Column(nullable = false, precision = 4, scale = 1)
    private BigDecimal temperature;

    @Column(nullable = false)
    private Integer pulse;

    @Column(name = "blood_pressure", length = 7)
    private String bloodPressure;

    @Column(nullable = false, length = 1000)
    private String notes;

    @Column(name = "completed_at", nullable = false)
    private LocalDateTime completedAt;

    protected Consultation() {
        // required by JPA
    }

    public Consultation(Appointment appointment, BigDecimal temperature, Integer pulse,
                        String bloodPressure, String notes) {
        this.appointment = appointment;
        this.temperature = temperature;
        this.pulse = pulse;
        this.bloodPressure = bloodPressure;
        this.notes = notes;
    }

    @PrePersist
    void onCreate() {
        this.completedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Appointment getAppointment() {
        return appointment;
    }

    public BigDecimal getTemperature() {
        return temperature;
    }

    public Integer getPulse() {
        return pulse;
    }

    public String getBloodPressure() {
        return bloodPressure;
    }

    public String getNotes() {
        return notes;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }
}
