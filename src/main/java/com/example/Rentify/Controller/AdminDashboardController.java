package com.example.Rentify.Controller;

import com.example.Rentify.dto.BookingResponse;
import com.example.Rentify.dto.CarResponse;
import com.example.Rentify.repo.BookingRepo;
import com.example.Rentify.repo.CarRepo;
import com.example.Rentify.service.SessionAuthorization;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/dashboard")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class AdminDashboardController {

    private final CarRepo carRepo;
    private final BookingRepo bookingRepo;
    private final SessionAuthorization authorization;

    public AdminDashboardController(CarRepo carRepo, BookingRepo bookingRepo, SessionAuthorization authorization) {
        this.carRepo = carRepo;
        this.bookingRepo = bookingRepo;
        this.authorization = authorization;
    }

    @GetMapping
    public Map<String, Object> getDashboard(HttpServletRequest request) {
        authorization.requireRole(request, "ADMIN");
        List<BookingResponse> recentBookings = bookingRepo.findTop5ByOrderByCreatedAtDesc()
                .stream().map(booking -> {
                    BookingResponse value = BookingResponse.from(booking);
                    String legacyLicenseUrl = booking.getLicenseImageUrl() == null
                            || booking.getLicenseImageUrl().isBlank()
                                    ? null : "/api/admin/bookings/" + value.id() + "/license";
                    return new BookingResponse(value.id(), value.customerName(), value.email(), value.phone(),
                            value.licenseNumber(), legacyLicenseUrl, value.car(),
                            value.rentalDuration(), value.durationCount(), value.pickupDate(), value.timeslot(),
                            value.rentalDetails(), value.totalPrice(), value.status(), value.createdAt(),
                            value.returnDate(), value.returnTime(), value.documentId(),
                            value.documentVerificationStatus(), value.rejectionReason(), value.paymentStatus());
                }).toList();
        List<CarResponse> recentCars = carRepo.findTop5ByOrderByCreatedAtDesc()
                .stream().map(CarResponse::from).toList();
        return Map.of(
                "totalCars", carRepo.count(),
                "availableCars", carRepo.countByAvailableTrue(),
                "totalBookings", bookingRepo.count(),
                "pendingRequests", bookingRepo.countByStatus("PENDING"),
                "recentBookings", recentBookings,
                "recentCars", recentCars);
    }
}
