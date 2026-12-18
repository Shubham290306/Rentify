package com.example.Rentify.Controller;

import com.example.Rentify.dto.CarPeriodAvailabilityResponse;
import com.example.Rentify.dto.CarResponse;
import com.example.Rentify.repo.CarRepo;
import com.example.Rentify.service.BookingService;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/cars")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class CarController {

    private final CarRepo carRepo;
    private final BookingService bookingService;

    public CarController(CarRepo carRepo, BookingService bookingService) {
        this.carRepo = carRepo;
        this.bookingService = bookingService;
    }
    
    @GetMapping
    public List<CarResponse> getCars() {
        return carRepo.findAllByOrderByCreatedAtDesc().stream().map(CarResponse::from).toList();
    }

    @GetMapping("/availability")
    public List<Long> getAvailableCars(
            @RequestParam LocalDate pickupDate,
            @RequestParam String rentalDuration,
            @RequestParam(defaultValue = "1") int durationCount) {
        return bookingService.availableCarIds(pickupDate, rentalDuration, durationCount);
    }

    @GetMapping("/availability/period")
    public List<Long> getAvailableCarsForPeriod(
            @RequestParam LocalDate pickupDate,
            @RequestParam LocalTime pickupTime,
            @RequestParam LocalDate returnDate,
            @RequestParam LocalTime returnTime) {
        return bookingService.availableCarIdsForPeriod(
                pickupDate.atTime(pickupTime), returnDate.atTime(returnTime));
    }

    @GetMapping("/{id}/availability/period")
    public CarPeriodAvailabilityResponse getCarAvailabilityForPeriod(
            @PathVariable Long id,
            @RequestParam LocalDate pickupDate,
            @RequestParam LocalTime pickupTime,
            @RequestParam LocalDate returnDate,
            @RequestParam LocalTime returnTime) {
        return bookingService.carAvailabilityForPeriod(
                id, pickupDate.atTime(pickupTime), returnDate.atTime(returnTime));
    }

    @GetMapping("/{id}")
    public CarResponse getCar(@PathVariable Long id) {
        return carRepo.findById(id).map(CarResponse::from)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Car not found"));
    }
}
