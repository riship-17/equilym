package com.opd.dto;

import com.opd.entity.Gender;

public record PatientResponse(Long id, String name, Gender gender, Integer age, String phone) {
}
