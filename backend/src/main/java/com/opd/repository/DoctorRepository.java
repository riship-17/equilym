package com.opd.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.opd.entity.Doctor;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {

    List<Doctor> findAllByOrderByNameAsc();
}
