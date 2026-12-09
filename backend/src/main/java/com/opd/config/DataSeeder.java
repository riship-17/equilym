package com.opd.config;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.opd.entity.Doctor;
import com.opd.entity.Gender;
import com.opd.entity.Patient;
import com.opd.repository.DoctorRepository;
import com.opd.repository.PatientRepository;

/** Seeds demo rows only when the tables are empty. Fictional data only. */
@Component
public class DataSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;

    public DataSeeder(DoctorRepository doctorRepository, PatientRepository patientRepository) {
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
    }

    @Override
    public void run(String... args) {
        if (doctorRepository.count() == 0) {
            doctorRepository.saveAll(List.of(
                    new Doctor("Dr. Ananya Rao", "General Medicine"),
                    new Doctor("Dr. Vikram Mehta", "Pediatrics"),
                    new Doctor("Dr. Sara Thomas", "Orthopedics"),
                    new Doctor("Dr. Imran Khan", "Dermatology")));
            log.info("Seeded 4 doctors");
        }
        if (patientRepository.count() == 0) {
            patientRepository.saveAll(List.of(
                    new Patient("Test Patient One", Gender.MALE, 34, "9000000001"),
                    new Patient("Test Patient Two", Gender.FEMALE, 28, "9000000002"),
                    new Patient("Test Patient Three", Gender.OTHER, 51, "9000000003")));
            log.info("Seeded 3 demo patients");
        }
    }
}
