package com.example.Rentify.service;

import com.example.Rentify.entity.User;
import com.example.Rentify.repo.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.NoSuchElementException;

@Service
public class AdminService {

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private BCryptPasswordEncoder passwordEncoder;

    public User adminLogin(String email, String password) {
        User admin = userRepo.findByEmail(email)
                .orElseThrow(() -> new NoSuchElementException("Admin not found with this email"));

        if (!"ADMIN".equalsIgnoreCase(admin.getRole())) {
            throw new SecurityException("Access denied. Not an admin account");
        }

        if (!passwordEncoder.matches(password, admin.getPassword())) {
            throw new IllegalArgumentException("Invalid password");
        }

        return admin;
    }
}
