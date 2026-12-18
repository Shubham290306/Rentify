package com.example.Rentify.dto;

import com.example.Rentify.entity.Booking;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record BookingResponse(
        Long id,
        String customerName,
        String email,
        String phone,
        String licenseNumber,
        String licenseImageUrl,
        CarResponse car,
        String rentalDuration,
        int durationCount,
        LocalDate pickupDate,
        String timeslot,
        String rentalDetails,
        BigDecimal totalPrice,
        String status,
        LocalDateTime createdAt,
        LocalDate returnDate,
        String returnTime,
        Long documentId,
        String documentVerificationStatus,
        String rejectionReason,
        String paymentStatus) {

    public static BookingResponse from(Booking booking) {
        var document = booking.getUserDocument();
        return new BookingResponse(booking.getId(), booking.getUser().getName(), booking.getUser().getEmail(),
                booking.getUser().getPhone(), booking.getLicenseNumber(), booking.getLicenseImageUrl(),
                CarResponse.from(booking.getCar()), booking.getRentalDuration(), booking.getDurationCount(),
                booking.getPickupDate(), booking.getTimeslot(), booking.getRentalDetails(),
                booking.getTotalPrice(), booking.getStatus(), booking.getCreatedAt(), booking.getReturnDate(),
                booking.getReturnTime(), document == null ? null : document.getId(),
                document == null ? null : document.getVerificationStatus(), booking.getRejectionReason(),
                booking.getPaymentStatus() == null ? "UNPAID" : booking.getPaymentStatus());
    }
}
