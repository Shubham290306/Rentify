package com.example.Rentify.config;

import com.example.Rentify.entity.User;
import com.example.Rentify.repo.UserRepo;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final UserRepo userRepo;

    public JwtFilter(JwtUtil jwtUtil, UserRepo userRepo) {
        this.jwtUtil = jwtUtil;
        this.userRepo = userRepo;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null) {
            if (!header.startsWith("Bearer ") || header.length() <= 7) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid Authorization header");
                return;
            }
            if (!authenticateToken(header.substring(7), response)) {
                return;
            }
        } else if (!authenticateSession(request)) {
            SecurityContextHolder.clearContext();
        }

        chain.doFilter(request, response);
    }

    private boolean authenticateToken(String token, HttpServletResponse response) throws IOException {
        try {
            String email = jwtUtil.extractEmail(token);
            String tokenRole = jwtUtil.extractRole(token);
            Optional<User> user = userRepo.findByEmail(email);
            if (user.isEmpty() || !hasSupportedRole(user.get().getRole())
                    || tokenRole == null || !tokenRole.equalsIgnoreCase(user.get().getRole())) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid or expired token");
                return false;
            }
            setAuthentication(user.get());
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Invalid or expired token");
            return false;
        }
    }

    private boolean authenticateSession(HttpServletRequest request) {
        Object id = Optional.ofNullable(request.getSession(false))
                .map(session -> session.getAttribute("userId"))
                .orElse(null);
        if (!(id instanceof Long userId)) {
            return false;
        }
        Optional<User> user = userRepo.findById(userId);
        if (user.isEmpty() || !hasSupportedRole(user.get().getRole())) {
            return false;
        }
        setAuthentication(user.get());
        return true;
    }

    private boolean hasSupportedRole(String role) {
        return "USER".equalsIgnoreCase(role) || "ADMIN".equalsIgnoreCase(role);
    }

    private void setAuthentication(User user) {
        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                user.getEmail(), null, List.of(new SimpleGrantedAuthority(user.getRole())));
        SecurityContextHolder.getContext().setAuthentication(authentication);
    }
}
