package com.example.Rentify.Controller;

import com.example.Rentify.dto.BookingResponse;
import com.example.Rentify.dto.CreateBookingRequest;
import com.example.Rentify.entity.Booking;
import com.example.Rentify.service.BookingService;
import com.example.Rentify.service.SessionAuthorization;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bookings")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class BookingController {

    private final BookingService bookingService;
    private final SessionAuthorization authorization;

    public BookingController(BookingService bookingService, SessionAuthorization authorization) {
        this.bookingService = bookingService;
        this.authorization = authorization;
    }

    @PostMapping
    public BookingResponse create(HttpServletRequest request, @RequestBody CreateBookingRequest body) {
        var user = authorization.requireRole(request, "USER");
        Booking booking = bookingService.create(user, body.carId(), body.rentalDuration(),
                body.pickupDate(), body.pickupTime(), body.returnDate(), body.returnTime(), body.rentalDetails());
        return BookingResponse.from(booking);
    }

    @PatchMapping("/{id}/cancel")
    public BookingResponse cancel(HttpServletRequest request, @PathVariable Long id) {
        var user = authorization.requireRole(request, "USER");
        return BookingResponse.from(bookingService.cancel(id, user.getId()));
    }

    @GetMapping("/mine")
    public List<BookingResponse> getMine(HttpServletRequest request) {
        var user = authorization.requireRole(request, "USER");
        return bookingService.customerBookings(user.getId()).stream().map(BookingResponse::from).toList();
    }
}
