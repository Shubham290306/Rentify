package com.example.Rentify.dto;

import java.time.LocalDateTime;

public record UnavailablePeriodResponse(LocalDateTime start, LocalDateTime end) {
}
