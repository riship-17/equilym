package com.opd.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.opd.dto.DoctorRequest;
import com.opd.dto.DoctorResponse;
import com.opd.entity.Doctor;
import com.opd.exception.ResourceNotFoundException;
import com.opd.repository.DoctorRepository;

@Service
public class DoctorService {

    private final DoctorRepository doctorRepository;

    public DoctorService(DoctorRepository doctorRepository) {
        this.doctorRepository = doctorRepository;
    }

    @Transactional(readOnly = true)
    public List<DoctorResponse> findAll() {
        return doctorRepository.findAllByOrderByNameAsc().stream()
                .map(DoctorService::toResponse)
                .toList();
    }

    @Transactional
    public DoctorResponse add(DoctorRequest request) {
        Doctor doctor = new Doctor(request.name().trim(), request.specialization().trim());
        return toResponse(doctorRepository.save(doctor));
    }

    public Doctor getDoctorOrThrow(Long id) {
        return doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor " + id + " not found"));
    }

    static DoctorResponse toResponse(Doctor doctor) {
        return new DoctorResponse(doctor.getId(), doctor.getName(), doctor.getSpecialization());
    }
}
