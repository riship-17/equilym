package com.opd.service;

import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.opd.dto.LoginRequest;
import com.opd.dto.LoginResponse;
import com.opd.exception.UnauthorizedException;

/**
 * DEMO LOGIN ONLY - this is not real authentication. Users are hard-coded, the returned
 * token is a random UUID that is never stored or validated, and NO endpoint is secured.
 */
@Service
public class AuthService {

    private record DemoUser(String password, String displayName, String role) {
    }

    private static final Map<String, DemoUser> USERS = Map.of(
            "admin", new DemoUser("admin123", "Dr. Ananya Rao", "ADMIN"),
            "reception", new DemoUser("reception123", "Front Desk", "RECEPTION"),
            "doctor", new DemoUser("doctor123", "Dr. Vikram Mehta", "DOCTOR"));

    public LoginResponse login(LoginRequest request) {
        DemoUser user = USERS.get(request.username());
        if (user == null || !user.password().equals(request.password())) {
            throw new UnauthorizedException("Invalid username or password");
        }
        return new LoginResponse(UUID.randomUUID().toString(), request.username(),
                user.displayName(), user.role());
    }
}
