package com.example.Rentify.service;

import com.example.Rentify.entity.User;
import com.example.Rentify.repo.UserRepo;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class SessionAuthorization {

    private final UserRepo userRepo;

    public SessionAuthorization(UserRepo userRepo) {
        this.userRepo = userRepo;
    }

    public User requireRole(HttpServletRequest request, String role) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()
                && authentication.getPrincipal() instanceof String email) {
            User user = userRepo.findByEmail(email)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required"));
            if (!Objects.equals(role, user.getRole())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Insufficient permissions");
            }
            return user;
        }

        HttpSession session = request.getSession(false);
        Object id = session == null ? null : session.getAttribute("userId");
        if (!(id instanceof Long userId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required");
        }

        User user = userRepo.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in required"));
        if (!Objects.equals(role, user.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Insufficient permissions");
        }
        return user;
    }
}
