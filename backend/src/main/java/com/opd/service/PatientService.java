package com.opd.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.opd.dto.PatientRequest;
import com.opd.dto.PatientResponse;
import com.opd.entity.Patient;
import com.opd.exception.ResourceNotFoundException;
import com.opd.repository.PatientRepository;

@Service
public class PatientService {

    private final PatientRepository patientRepository;

    public PatientService(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    @Transactional
    public PatientResponse register(PatientRequest request) {
        Patient patient = new Patient(
                request.name().trim(),
                request.gender(),
                request.age(),
                request.phone().trim());
        return toResponse(patientRepository.save(patient));
    }

    @Transactional(readOnly = true)
    public List<PatientResponse> search(String search) {
        List<Patient> patients = (search == null || search.isBlank())
                ? patientRepository.findAllByOrderByIdDesc()
                : patientRepository.findByNameContainingIgnoreCaseOrPhoneContainingOrderByIdDesc(
                        search.trim(), search.trim());
        return patients.stream().map(PatientService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PatientResponse findById(Long id) {
        return toResponse(getPatientOrThrow(id));
    }

    /** Shared with other services so the 404 message stays identical. */
    public Patient getPatientOrThrow(Long id) {
        return patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient " + id + " not found"));
    }

    static PatientResponse toResponse(Patient patient) {
        return new PatientResponse(
                patient.getId(),
                patient.getName(),
                patient.getGender(),
                patient.getAge(),
                patient.getPhone());
    }
}
