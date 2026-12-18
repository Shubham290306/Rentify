package com.example.Rentify.dto;

import java.util.List;

public record CarPeriodAvailabilityResponse(
        boolean available,
        List<UnavailablePeriodResponse> unavailablePeriods) {
}
