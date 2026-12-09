package com.opd.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.opd.dto.ConsultationRequest;
import com.opd.dto.ConsultationResponse;
import com.opd.service.ConsultationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/consultations")
public class ConsultationController {

    private final ConsultationService consultationService;

    public ConsultationController(ConsultationService consultationService) {
        this.consultationService = consultationService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConsultationResponse complete(@Valid @RequestBody ConsultationRequest request) {
        return consultationService.complete(request);
    }

    @GetMapping("/patient/{patientId}")
    public List<ConsultationResponse> byPatient(@PathVariable Long patientId) {
        return consultationService.findByPatient(patientId);
    }
}
