package com.example.Rentify.Controller;

import com.example.Rentify.config.JwtUtil;
import com.example.Rentify.entity.User;
import com.example.Rentify.service.SessionAuthorization;
import com.example.Rentify.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/users")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class UserController {

    @Autowired
    private UserService userService;

    @Autowired
    private SessionAuthorization authorization;

    @Autowired
    private JwtUtil jwtUtil;

    private boolean isValidEmail(String email) {
        if (email == null) {
            return false;
        }
        String emailRegex = "^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$";
        return email.matches(emailRegex);
    }

    @PostMapping("/add")
    public ResponseEntity<Map<String, Object>> register(@RequestBody(required = false) Map<String, String> request) {
        Map<String, Object> response = new LinkedHashMap<>();

        if (request == null) {
            response.put("success", false);
            response.put("message", "Request body is missing");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        String name = request.get("name");
        String email = request.get("email");
        String phone = request.get("phone");
        String address = request.get("address");
        String password = request.get("password");

        if (name == null || name.trim().isEmpty() ||
            email == null || email.trim().isEmpty() ||
            phone == null || phone.trim().isEmpty() ||
            password == null || password.trim().isEmpty()) {
            response.put("success", false);
            response.put("message", "All fields are required (name, email, phone, password)");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        if (!phone.matches("[0-9]{10}")) {
            response.put("success", false);
            response.put("message", "Phone number must be exactly 10 digits");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        if (!isValidEmail(email)) {
            response.put("success", false);
            response.put("message", "Invalid email format");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        if (password.length() < 6) {
            response.put("success", false);
            response.put("message", "Password must be at least 6 characters");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        try {
            User user = new User();
            user.setName(name.trim());
            user.setEmail(email.trim());
            user.setPhone(phone.trim());
            user.setAddress(address == null || address.isBlank() ? null : address.trim());
            user.setPassword(password);

            userService.register(user);

            response.put("success", true);
            response.put("message", "User registered successfully");
            return ResponseEntity.status(HttpStatus.OK).body(response);
        } catch (IllegalArgumentException e) {
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
        }
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody(required = false) Map<String, String> request,
            HttpServletRequest servletRequest) {
        Map<String, Object> response = new LinkedHashMap<>();

        if (request == null) {
            response.put("success", false);
            response.put("message", "Request body is missing");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        String email = request.get("email");
        String password = request.get("password");

        if (email == null || email.trim().isEmpty() ||
            password == null || password.trim().isEmpty()) {
            response.put("success", false);
            response.put("message", "Email and password are required");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        if (!isValidEmail(email)) {
            response.put("success", false);
            response.put("message", "Invalid email format");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        if (password.length() < 6) {
            response.put("success", false);
            response.put("message", "Password must be at least 6 characters");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        try {
            User user = userService.login(email.trim(), password);
            establishSession(servletRequest, user);

            Map<String, Object> userData = new LinkedHashMap<>();
            userData.put("id", user.getId());
            userData.put("name", user.getName());
            userData.put("email", user.getEmail());
            userData.put("phone", user.getPhone());
            userData.put("address", user.getAddress());
            userData.put("createdAt", user.getCreatedAt());
            userData.put("role", user.getRole());

            response.put("success", true);
            response.put("message", "Login successful");
            response.put("user", userData);
            response.put("token", jwtUtil.generateToken(user.getEmail(), user.getRole()));
            return ResponseEntity.status(HttpStatus.OK).body(response);
        } catch (NoSuchElementException e) {
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } catch (SecurityException e) {
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        } catch (IllegalArgumentException e) {
            response.put("success", false);
            response.put("message", "Invalid credentials");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> currentUser(HttpServletRequest request) {
        User user = authorization.requireRole(request, "USER");
        return ResponseEntity.ok(Map.of("success", true, "user", userData(user)));
    }

    @PutMapping("/me")
    public ResponseEntity<Map<String, Object>> updateCurrentUser(
            @RequestBody(required = false) Map<String, String> request,
            HttpServletRequest servletRequest) {
        if (request == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Request body is missing"));
        }
        User user = authorization.requireRole(servletRequest, "USER");
        try {
            User updated = userService.updateProfile(
                    user.getId(), request.get("name"), request.get("phone"), request.get("address"));
            return ResponseEntity.ok(Map.of("success", true, "user", userData(updated)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    private Map<String, Object> userData(User user) {
        Map<String, Object> userData = new LinkedHashMap<>();
        userData.put("id", user.getId());
        userData.put("name", user.getName());
        userData.put("email", user.getEmail());
        userData.put("phone", user.getPhone());
        userData.put("address", user.getAddress());
        userData.put("createdAt", user.getCreatedAt());
        userData.put("role", user.getRole());
        return userData;
    }

    private void establishSession(HttpServletRequest request, User user) {
        HttpSession existing = request.getSession(false);
        if (existing != null) {
            existing.invalidate();
        }
        HttpSession session = request.getSession(true);
        session.setAttribute("userId", user.getId());
        session.setAttribute("role", user.getRole());
    }

    @PostMapping("/forgotpassword")
    public ResponseEntity<Map<String, Object>> forgotPassword(@RequestBody(required = false) Map<String, String> request) {
        Map<String, Object> response = new LinkedHashMap<>();

        if (request == null) {
            response.put("success", false);
            response.put("message", "Request body is missing");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        String email = request.get("email");

        if (email == null || email.trim().isEmpty()) {
            response.put("success", false);
            response.put("message", "Email is required");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        if (!isValidEmail(email)) {
            response.put("success", false);
            response.put("message", "Invalid email format");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        try {
            userService.forgotPassword(email.trim());
            response.put("success", true);
            response.put("message", "OTP sent to your email successfully");
            return ResponseEntity.status(HttpStatus.OK).body(response);
        } catch (NoSuchElementException e) {
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }
    }

    @PostMapping("/verifyotp")
    public ResponseEntity<Map<String, Object>> verifyOtp(@RequestBody(required = false) Map<String, String> request) {
        Map<String, Object> response = new LinkedHashMap<>();

        if (request == null) {
            response.put("success", false);
            response.put("message", "Request body is missing");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        String email = request.get("email");
        String otp = request.get("otp");

        if (email == null || email.trim().isEmpty() ||
            otp == null || otp.trim().isEmpty()) {
            response.put("success", false);
            response.put("message", "Email and OTP are required");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        if (!isValidEmail(email)) {
            response.put("success", false);
            response.put("message", "Invalid email format");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        try {
            userService.verifyOtp(email.trim(), otp.trim());
            response.put("success", true);
            response.put("message", "OTP verified successfully");
            return ResponseEntity.status(HttpStatus.OK).body(response);
        } catch (NoSuchElementException e) {
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } catch (IllegalArgumentException | IllegalStateException e) {
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
    }

    @PostMapping("/resetpassword")
    public ResponseEntity<Map<String, Object>> resetPassword(@RequestBody(required = false) Map<String, String> request) {
        Map<String, Object> response = new LinkedHashMap<>();

        if (request == null) {
            response.put("success", false);
            response.put("message", "Request body is missing");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        String email = request.get("email");
        String otp = request.get("otp");
        String newPassword = request.get("newPassword");

        if (email == null || email.trim().isEmpty() ||
            otp == null || otp.trim().isEmpty() ||
            newPassword == null || newPassword.trim().isEmpty()) {
            response.put("success", false);
            response.put("message", "Email, OTP, and new password are required");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        if (!isValidEmail(email)) {
            response.put("success", false);
            response.put("message", "Invalid email format");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        if (newPassword.length() < 6) {
            response.put("success", false);
            response.put("message", "Password must be at least 6 characters");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }

        try {
            userService.resetPassword(email.trim(), otp.trim(), newPassword);
            response.put("success", true);
            response.put("message", "Password reset successfully");
            return ResponseEntity.status(HttpStatus.OK).body(response);
        } catch (NoSuchElementException e) {
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        } catch (IllegalArgumentException | IllegalStateException e) {
            response.put("success", false);
            response.put("message", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
    }
}
