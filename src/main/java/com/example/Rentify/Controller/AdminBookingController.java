package com.example.Rentify.Controller;

import com.example.Rentify.dto.BookingResponse;
import com.example.Rentify.entity.Booking;
import com.example.Rentify.repo.BookingRepo;
import com.example.Rentify.service.BookingService;
import com.example.Rentify.service.ImageStorageService;
import com.example.Rentify.service.SessionAuthorization;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/admin/bookings")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class AdminBookingController {

    private final BookingService bookingService;
    private final BookingRepo bookingRepo;
    private final SessionAuthorization authorization;
    private final ImageStorageService imageStorage;

    public AdminBookingController(BookingService bookingService, BookingRepo bookingRepo,
            SessionAuthorization authorization, ImageStorageService imageStorage) {
        this.bookingService = bookingService;
        this.bookingRepo = bookingRepo;
        this.authorization = authorization;
        this.imageStorage = imageStorage;
    }

    @GetMapping
    public List<BookingResponse> getBookings(HttpServletRequest request,
            @RequestParam(required = false) String status) {
        authorization.requireRole(request, "ADMIN");
        return bookingService.allBookings(status).stream().map(this::response).toList();
    }

    @PatchMapping("/{id}/status")
    public BookingResponse updateStatus(HttpServletRequest request, @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        authorization.requireRole(request, "ADMIN");
        return response(bookingService.updateStatus(id, body.get("status"), body.get("reason")));
    }

    @GetMapping("/{id}/license")
    public ResponseEntity<Resource> getLicense(HttpServletRequest request, @PathVariable Long id) throws IOException {
        authorization.requireRole(request, "ADMIN");
        Booking booking = bookingService.findById(id);
        if (booking.getLicenseImageUrl() == null || booking.getLicenseImageUrl().isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "License image not found");
        }
        try {
            var path = imageStorage.resolveLicense(booking.getLicenseImageUrl());
            MediaType contentType = imageStorage.contentType(path);
            if (!contentType.getType().equals("image")) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "License image not found");
            }
            return ResponseEntity.ok().contentType(contentType).body(new FileSystemResource(path));
        } catch (java.nio.file.NoSuchFileException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "License image not found");
        }
    }

    private BookingResponse response(Booking booking) {
        BookingResponse value = BookingResponse.from(booking);
        String legacyLicenseUrl = value.licenseImageUrl() == null || value.licenseImageUrl().isBlank()
                ? null : "/api/admin/bookings/" + value.id() + "/license";
        return new BookingResponse(value.id(), value.customerName(), value.email(), value.phone(),
                value.licenseNumber(), legacyLicenseUrl, value.car(),
                value.rentalDuration(), value.durationCount(), value.pickupDate(), value.timeslot(),
                value.rentalDetails(), value.totalPrice(), value.status(), value.createdAt(),
                value.returnDate(), value.returnTime(), value.documentId(),
                value.documentVerificationStatus(), value.rejectionReason(), value.paymentStatus());
    }
}
