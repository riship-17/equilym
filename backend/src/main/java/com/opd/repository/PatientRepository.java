package com.opd.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.opd.entity.Patient;

public interface PatientRepository extends JpaRepository<Patient, Long> {

    List<Patient> findAllByOrderByIdDesc();

    List<Patient> findByNameContainingIgnoreCaseOrPhoneContainingOrderByIdDesc(String name, String phone);
}
