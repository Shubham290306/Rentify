package com.example.Rentify.dto;

import java.time.LocalDate;

public record CreateBookingRequest(
        Long carId,
        String rentalDuration,
        LocalDate pickupDate,
        String pickupTime,
        LocalDate returnDate,
        String returnTime,
        String rentalDetails) {
}
