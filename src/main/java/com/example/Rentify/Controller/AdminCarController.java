package com.example.Rentify.Controller;

import com.example.Rentify.dto.CarResponse;
import com.example.Rentify.entity.Car;
import com.example.Rentify.repo.BookingRepo;
import com.example.Rentify.repo.CarRepo;
import com.example.Rentify.repo.WishlistItemRepo;
import com.example.Rentify.service.ImageStorageService;
import com.example.Rentify.service.SessionAuthorization;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/admin/cars")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class AdminCarController {

    private static final Set<String> CATEGORIES = Set.of("SUV", "SEDAN", "SPORTS", "LUXURY", "HATCHBACK");
    private static final Set<String> FUELS = Set.of("PETROL", "DIESEL", "ELECTRIC", "HYBRID");
    private static final Set<String> TRANSMISSIONS = Set.of("AUTOMATIC", "MANUAL");

    private final CarRepo carRepo;
    private final BookingRepo bookingRepo;
    private final WishlistItemRepo wishlistRepo;
    private final SessionAuthorization authorization;
    private final ImageStorageService imageStorage;

    public AdminCarController(CarRepo carRepo, BookingRepo bookingRepo, WishlistItemRepo wishlistRepo,
            SessionAuthorization authorization, ImageStorageService imageStorage) {
        this.carRepo = carRepo;
        this.bookingRepo = bookingRepo;
        this.wishlistRepo = wishlistRepo;
        this.authorization = authorization;
        this.imageStorage = imageStorage;
    }

    @GetMapping
    public List<CarResponse> getCars(HttpServletRequest request) {
        authorization.requireRole(request, "ADMIN");
        return carRepo.findAllByOrderByCreatedAtDesc().stream().map(CarResponse::from).toList();
    }

    @PostMapping(consumes = "multipart/form-data")
    public CarResponse create(HttpServletRequest request, @RequestParam String name, @RequestParam String brand,
            @RequestParam String category, @RequestParam String fuelType, @RequestParam String transmission,
            @RequestParam BigDecimal hourlyRate, @RequestParam BigDecimal dailyRate, @RequestParam BigDecimal weeklyRate,
            @RequestParam(required = false) String description, @RequestParam(required = false) String imageUrl,
            @RequestParam(required = false, defaultValue = "true") boolean available,
            @RequestParam(required = false) MultipartFile image) throws IOException {
        authorization.requireRole(request, "ADMIN");
        Car car = new Car();
        applyFields(car, name, brand, category, fuelType, transmission, hourlyRate, dailyRate, weeklyRate,
                description, imageUrl, available);
        if (image != null && !image.isEmpty()) {
            car.setImageUrl("/api/media/" + imageStorage.storeCarImage(image));
        }
        return CarResponse.from(carRepo.save(car));
    }

    @PutMapping(value = "/{id}", consumes = "multipart/form-data")
    public CarResponse update(HttpServletRequest request, @PathVariable Long id, @RequestParam String name,
            @RequestParam String brand, @RequestParam String category, @RequestParam String fuelType,
            @RequestParam String transmission, @RequestParam BigDecimal hourlyRate, @RequestParam BigDecimal dailyRate,
            @RequestParam BigDecimal weeklyRate, @RequestParam(required = false) String description,
            @RequestParam(required = false) String imageUrl,
            @RequestParam(required = false, defaultValue = "true") boolean available,
            @RequestParam(required = false) MultipartFile image) throws IOException {
        authorization.requireRole(request, "ADMIN");
        Car car = carRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Car not found"));
        applyFields(car, name, brand, category, fuelType, transmission, hourlyRate, dailyRate, weeklyRate,
                description, imageUrl, available);
        if (image != null && !image.isEmpty()) {
            car.setImageUrl("/api/media/" + imageStorage.storeCarImage(image));
        } else if (imageUrl != null && !imageUrl.isBlank()) {
            car.setImageUrl(imageUrl.trim());
        }
        return CarResponse.from(carRepo.save(car));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public void delete(HttpServletRequest request, @PathVariable Long id) {
        authorization.requireRole(request, "ADMIN");
        if (!carRepo.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Car not found");
        }
        if (bookingRepo.existsByCar_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cars with booking history cannot be deleted");
        }
        wishlistRepo.deleteByCar_Id(id);
        carRepo.deleteById(id);
    }

    private void applyFields(Car car, String name, String brand, String category, String fuelType,
            String transmission, BigDecimal hourlyRate, BigDecimal dailyRate, BigDecimal weeklyRate,
            String description, String imageUrl, boolean available) {
        if (name.isBlank() || brand.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Car name and brand are required");
        }
        validateChoice(category, CATEGORIES, "category");
        validateChoice(fuelType, FUELS, "fuel type");
        validateChoice(transmission, TRANSMISSIONS, "transmission");
        if (hourlyRate.signum() < 0 || dailyRate.signum() < 0 || weeklyRate.signum() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rates cannot be negative");
        }

        car.setName(name.trim());
        car.setBrand(brand.trim());
        car.setCategory(canonicalCategory(category));
        car.setFuelType(canonicalFuel(fuelType));
        car.setTransmission(canonicalTransmission(transmission));
        car.setHourlyRate(hourlyRate);
        car.setDailyRate(dailyRate);
        car.setWeeklyRate(weeklyRate);
        car.setDescription(description == null ? "" : description.trim());
        car.setAvailable(available);
        if (imageUrl != null && !imageUrl.isBlank()) {
            car.setImageUrl(imageUrl.trim());
        }
    }

    private void validateChoice(String value, Set<String> allowed, String label) {
        if (value == null || !allowed.contains(value.toUpperCase(Locale.ROOT))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid " + label);
        }
    }

    private String canonicalCategory(String value) {
        return switch (value.toUpperCase(Locale.ROOT)) {
            case "SUV" -> "SUV";
            case "SEDAN" -> "Sedan";
            case "SPORTS" -> "Sports";
            case "LUXURY" -> "Luxury";
            default -> "Hatchback";
        };
    }

    private String canonicalFuel(String value) {
        return switch (value.toUpperCase(Locale.ROOT)) {
            case "PETROL" -> "Petrol";
            case "DIESEL" -> "Diesel";
            case "HYBRID" -> "Hybrid";
            default -> "Electric";
        };
    }

    private String canonicalTransmission(String value) {
        return switch (value.toUpperCase(Locale.ROOT)) {
            case "AUTOMATIC" -> "Automatic";
            default -> "Manual";
        };
    }
}
