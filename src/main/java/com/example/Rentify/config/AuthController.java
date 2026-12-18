package com.example.Rentify.config;

import com.example.Rentify.entity.User;
import com.example.Rentify.repo.UserRepo;
import com.example.Rentify.service.AdminService;
import com.example.Rentify.service.UserService;
import java.util.Map;
import java.util.NoSuchElementException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class AuthController {

    private final AdminService adminService;
    private final JwtUtil jwtUtil;
    private final UserRepo userRepo;
    private final UserService userService;

    public AuthController(AdminService adminService, JwtUtil jwtUtil, UserRepo userRepo, UserService userService) {
        this.adminService = adminService;
        this.jwtUtil = jwtUtil;
        this.userRepo = userRepo;
        this.userService = userService;
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody(required = false) LoginRequest request) {
        if (request == null || request.email() == null || request.email().isBlank()
                || request.password() == null || request.password().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Email and password are required"));
        }

        User user = userRepo.findByEmail(request.email().trim()).orElse(null);
        if (user == null) {
            return invalidCredentials();
        }

        try {
            user = "ADMIN".equalsIgnoreCase(user.getRole())
                    ? adminService.adminLogin(request.email().trim(), request.password())
                    : userService.login(request.email().trim(), request.password());
        } catch (NoSuchElementException | SecurityException | IllegalArgumentException e) {
            return invalidCredentials();
        }

        return ResponseEntity.ok(Map.of(
                "success", true,
                "token", jwtUtil.generateToken(user.getEmail(), user.getRole()),
                "role", user.getRole(),
                "userId", user.getId()));
    }

    private ResponseEntity<Map<String, Object>> invalidCredentials() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("success", false, "message", "Invalid credentials"));
    }

    public record LoginRequest(String email, String password) {
    }
}
