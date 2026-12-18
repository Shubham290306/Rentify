package com.example.Rentify.service;

import com.example.Rentify.entity.PasswordResetOtp;
import com.example.Rentify.entity.User;
import com.example.Rentify.repo.PasswordResetOtpRepo;
import com.example.Rentify.repo.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.Random;

@Service
public class UserService {

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private PasswordResetOtpRepo passwordResetOtpRepo;

    @Autowired
    private EmailService emailService;

    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    public User register(User user) {
        if (userRepo.existsByEmail(user.getEmail())) {
            throw new IllegalArgumentException("Email already registered");
        }

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setRole("USER");
        User savedUser = userRepo.save(user);

        try {
            emailService.sendEmail(
                savedUser.getEmail(),
                "Welcome to Rentify",
                "Hello " + savedUser.getName() + ",\n\nWelcome to Rentify! Your account has been registered successfully.\n\nBest regards,\nRentify Team"
            );
        } catch (Exception e) {
            System.err.println("Failed to send welcome email: " + e.getMessage());
        }

        return savedUser;
    }

    public User login(String email, String password) {
        User user = userRepo.findByEmail(email)
                .orElseThrow(() -> new NoSuchElementException("User not found with this email"));

        if (!"USER".equalsIgnoreCase(user.getRole())) {
            throw new SecurityException("Access denied. Admin accounts cannot log in as regular users");
        }

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new IllegalArgumentException("Invalid password");
        }

        return user;
    }

    public Optional<User> findById(Long id) {
        return userRepo.findById(id);
    }

    @Transactional
    public User updateProfile(Long id, String name, String phone, String address) {
        User user = userRepo.findById(id)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
        if (name == null || name.isBlank() || name.trim().length() > 120) {
            throw new IllegalArgumentException("Enter a name of 1 to 120 characters");
        }
        if (phone == null || phone.isBlank() || phone.trim().length() > 40) {
            throw new IllegalArgumentException("Enter a valid phone number");
        }
        if (address != null && address.trim().length() > 500) {
            throw new IllegalArgumentException("Address must be 500 characters or fewer");
        }

        user.setName(name.trim());
        user.setPhone(phone.trim());
        user.setAddress(address == null || address.isBlank() ? null : address.trim());
        return userRepo.save(user);
    }

    public void forgotPassword(String email) {
        User user = userRepo.findByEmail(email)
                .orElseThrow(() -> new NoSuchElementException("Email not found"));

        // Generate 6-digit OTP (100000 - 999999)
        String otp = String.valueOf(100000 + new Random().nextInt(900000));
        LocalDateTime expiryTime = LocalDateTime.now().plusMinutes(5);

        // Save/Update in dedicated password_reset_otp table
        Optional<PasswordResetOtp> existingOtpOpt = passwordResetOtpRepo.findByEmail(email);
        PasswordResetOtp otpRecord;
        if (existingOtpOpt.isPresent()) {
            otpRecord = existingOtpOpt.get();
            otpRecord.setOtp(otp);
            otpRecord.setExpiryTime(expiryTime);
        } else {
            otpRecord = new PasswordResetOtp();
            otpRecord.setEmail(email);
            otpRecord.setOtp(otp);
            otpRecord.setExpiryTime(expiryTime);
        }
        passwordResetOtpRepo.save(otpRecord);

        try {
            emailService.sendEmail(
                user.getEmail(),
                "Rentify - Password Reset OTP",
                "Hello " + user.getName() + ",\n\nYour OTP for password reset is: " + otp + "\nThis OTP is valid for 5 minutes.\n\nBest regards,\nRentify Team"
            );
        } catch (Exception e) {
            System.err.println("Failed to send OTP email: " + e.getMessage());
        }
    }

    public boolean verifyOtp(String email, String otp) {
        if (!userRepo.existsByEmail(email)) {
            throw new NoSuchElementException("Email not found");
        }

        PasswordResetOtp otpRecord = passwordResetOtpRepo.findByEmailAndOtp(email, otp)
                .orElseThrow(() -> new IllegalArgumentException("Invalid OTP"));

        if (otpRecord.getExpiryTime() == null || LocalDateTime.now().isAfter(otpRecord.getExpiryTime())) {
            throw new IllegalStateException("OTP has expired");
        }

        return true;
    }

    public void resetPassword(String email, String otp, String newPassword) {
        User user = userRepo.findByEmail(email)
                .orElseThrow(() -> new NoSuchElementException("Email not found"));

        PasswordResetOtp otpRecord = passwordResetOtpRepo.findByEmailAndOtp(email, otp)
                .orElseThrow(() -> new IllegalArgumentException("Invalid OTP"));

        if (otpRecord.getExpiryTime() == null || LocalDateTime.now().isAfter(otpRecord.getExpiryTime())) {
            throw new IllegalStateException("OTP has expired");
        }

        // Update user's password
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepo.save(user);

        // Delete used OTP record from password_reset_otp table
        passwordResetOtpRepo.deleteByEmail(email);
    }
}
