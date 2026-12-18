package com.example.Rentify.dto;

import com.example.Rentify.entity.Car;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CarResponse(
        Long id,
        String name,
        String brand,
        String category,
        String fuelType,
        String transmission,
        BigDecimal hourlyRate,
        BigDecimal dailyRate,
        BigDecimal weeklyRate,
        String description,
        String imageUrl,
        boolean available,
        LocalDateTime createdAt) {

    public static CarResponse from(Car car) {
        return new CarResponse(car.getId(), car.getName(), car.getBrand(), car.getCategory(),
                car.getFuelType(), car.getTransmission(), car.getHourlyRate(), car.getDailyRate(),
                car.getWeeklyRate(), car.getDescription(), car.getImageUrl(), car.isAvailable(), car.getCreatedAt());
    }
}
