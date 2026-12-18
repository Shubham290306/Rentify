package com.example.Rentify.service;

import com.example.Rentify.dto.CarPeriodAvailabilityResponse;
import com.example.Rentify.dto.UnavailablePeriodResponse;
import com.example.Rentify.entity.Booking;
import com.example.Rentify.entity.Car;
import com.example.Rentify.entity.User;
import com.example.Rentify.entity.UserDocument;
import com.example.Rentify.repo.BookingRepo;
import com.example.Rentify.repo.CarRepo;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BookingService {

    private static final Set<String> DURATIONS = Set.of("HOURLY", "DAILY", "WEEKLY");
    private final BookingRepo bookingRepo;
    private final CarRepo carRepo;
    private final UserDocumentService documentService;
    private final EmailService emailService;

    public BookingService(
            BookingRepo bookingRepo,
            CarRepo carRepo,
            UserDocumentService documentService,
            EmailService emailService) {
        this.bookingRepo = bookingRepo;
        this.carRepo = carRepo;
        this.documentService = documentService;
        this.emailService = emailService;
    }

    @Transactional
    public Booking create(User user, Long carId, String rentalDuration,
            LocalDate pickupDate, String pickupTime, LocalDate returnDate, String returnTime,
            String rentalDetails) {
        String normalizedDuration = normalizeDuration(rentalDuration);
        LocalDateTime pickupAt = parseDateTime(pickupDate, pickupTime, "pickup");
        LocalDateTime returnAt = parseDateTime(returnDate, returnTime, "return");
        int durationCount = calculateDurationCount(normalizedDuration, pickupAt, returnAt);
        if (pickupAt.isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pickup time must be in the future");
        }
        if (rentalDetails != null && rentalDetails.length() > 2000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rental details must be 2000 characters or fewer");
        }

        UserDocument verifiedDocument = documentService.verifiedDocumentForRental(user.getId(), returnDate);
        Car car = carRepo.findByIdForUpdate(carId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Car not found"));
        if (!car.isAvailable()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This car is currently unavailable");
        }
        if (hasApprovedOverlap(carId, pickupAt, returnAt, null)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This car already has an approved booking during the selected rental period");
        }

        BigDecimal rate = switch (normalizedDuration) {
            case "HOURLY" -> car.getHourlyRate();
            case "DAILY" -> car.getDailyRate();
            default -> car.getWeeklyRate();
        };
        Booking booking = new Booking();
        booking.setUser(user);
        booking.setCar(car);
        booking.setUserDocument(verifiedDocument);
        booking.setRentalDuration(normalizedDuration);
        booking.setDurationCount(durationCount);
        booking.setPickupDate(pickupDate);
        booking.setTimeslot(pickupTime);
        booking.setReturnDate(returnDate);
        booking.setReturnTime(returnTime);
        booking.setRentalDetails(rentalDetails == null ? "" : rentalDetails.trim());
        booking.setLicenseNumber(verifiedDocument.getLicenseNumber());
        booking.setLicenseImageUrl("");
        booking.setTotalPrice(rate.multiply(BigDecimal.valueOf(durationCount)).setScale(2, RoundingMode.HALF_UP));
        booking.setStatus("PENDING");
        Booking saved = bookingRepo.save(booking);
        emailService.sendEmailAfterCommit(
                user.getEmail(),
                "Rentify booking request received",
                "Your booking request for " + car.getBrand() + " " + car.getName()
                        + " has been received and is pending approval.");
        return saved;
    }

    @Transactional(readOnly = true)
    public List<Long> availableCarIds(LocalDate pickupDate, String rentalDuration, int durationCount) {
        String normalizedDuration = validateRentalPeriod(rentalDuration, durationCount, pickupDate);
        LocalDateTime requestedStart = pickupDate.atStartOfDay();
        LocalDateTime requestedEnd = rentalEndExclusive(pickupDate, normalizedDuration, durationCount).atStartOfDay();
        List<Booking> approvedBookings = bookingRepo.findByStatusOrderByCreatedAtDesc("APPROVED");
        List<Long> availableIds = new ArrayList<>();
        for (Car car : carRepo.findAllByAvailableTrue()) {
            boolean overlaps = approvedBookings.stream()
                    .filter(booking -> Objects.equals(car.getId(), booking.getCar().getId()))
                    .anyMatch(booking -> periodsOverlap(
                            requestedStart, requestedEnd, bookingStart(booking), bookingEnd(booking)));
            if (!overlaps) availableIds.add(car.getId());
        }
        return availableIds;
    }

    @Transactional(readOnly = true)
    public List<Long> availableCarIdsForPeriod(LocalDateTime pickupAt, LocalDateTime returnAt) {
        validatePeriod(pickupAt, returnAt);
        List<Booking> approvedBookings = bookingRepo.findByStatusOrderByCreatedAtDesc("APPROVED");
        List<Long> availableIds = new ArrayList<>();
        for (Car car : carRepo.findAllByAvailableTrue()) {
            boolean overlaps = approvedBookings.stream()
                    .filter(booking -> Objects.equals(car.getId(), booking.getCar().getId()))
                    .anyMatch(booking -> periodsOverlap(
                            pickupAt, returnAt, bookingStart(booking), bookingEnd(booking)));
            if (!overlaps) availableIds.add(car.getId());
        }
        return availableIds;
    }

    @Transactional(readOnly = true)
    public CarPeriodAvailabilityResponse carAvailabilityForPeriod(
            Long carId, LocalDateTime pickupAt, LocalDateTime returnAt) {
        validatePeriod(pickupAt, returnAt);
        Car car = carRepo.findById(carId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Car not found"));
        List<UnavailablePeriodResponse> unavailablePeriods =
                bookingRepo.findByCar_IdAndStatusOrderByCreatedAtDesc(carId, "APPROVED").stream()
                        .filter(booking -> periodsOverlap(
                                pickupAt, returnAt, bookingStart(booking), bookingEnd(booking)))
                        .map(booking -> new UnavailablePeriodResponse(
                                bookingStart(booking), bookingEnd(booking)))
                        .toList();
        return new CarPeriodAvailabilityResponse(
                car.isAvailable() && unavailablePeriods.isEmpty(), unavailablePeriods);
    }

    @Transactional(readOnly = true)
    public List<Booking> customerBookings(Long userId) {
        return bookingRepo.findByUserIdOrderByCreatedAtDesc(userId);
    }

    @Transactional(readOnly = true)
    public List<Booking> allBookings(String status) {
        List<Booking> bookings = bookingRepo.findAllByOrderByCreatedAtDesc();
        if (status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)) return bookings;
        return bookings.stream().filter(booking -> status.equalsIgnoreCase(booking.getStatus())).toList();
    }

    @Transactional
    public Booking updateStatus(Long id, String status, String reason) {
        String normalizedStatus = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);
        if (!Set.of("APPROVED", "REJECTED").contains(normalizedStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be APPROVED or REJECTED");
        }
        String normalizedReason = reason == null ? "" : reason.trim();
        if ("REJECTED".equals(normalizedStatus) && normalizedReason.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A reason is required when rejecting a booking");
        }
        if (normalizedReason.length() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Review reason must be 1000 characters or fewer");
        }

        Booking booking = bookingRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (!"PENDING".equals(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending requests can be updated");
        }
        if ("APPROVED".equals(normalizedStatus)) {
            Car car = carRepo.findByIdForUpdate(booking.getCar().getId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Car not found"));
            if (!car.isAvailable()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "This car is currently unavailable");
            }
            if (hasApprovedOverlap(
                    car.getId(), bookingStart(booking), bookingEnd(booking), booking.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Another approved booking overlaps this rental period");
            }
            validateDocumentForApproval(booking);
        }

        booking.setStatus(normalizedStatus);
        booking.setRejectionReason("REJECTED".equals(normalizedStatus) ? normalizedReason : null);
        Booking saved = bookingRepo.save(booking);
        String subject = "Rentify booking " + normalizedStatus.toLowerCase(Locale.ROOT);
        String body = "Your booking request for " + booking.getCar().getBrand() + " "
                + booking.getCar().getName() + " is " + normalizedStatus.toLowerCase(Locale.ROOT) + ".";
        if ("REJECTED".equals(normalizedStatus)) body += "\nReview reason: " + normalizedReason;
        emailService.sendEmailAfterCommit(booking.getUser().getEmail(), subject, body);
        return saved;
    }

    @Transactional
    public Booking cancel(Long bookingId, Long userId) {
        Booking booking = bookingRepo.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (!Objects.equals(booking.getUser().getId(), userId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found");
        }
        if (!"PENDING".equals(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending bookings can be cancelled");
        }
        booking.setStatus("CANCELLED");
        Booking saved = bookingRepo.save(booking);
        emailService.sendEmailAfterCommit(
                booking.getUser().getEmail(),
                "Rentify booking cancelled",
                "Your pending booking request for " + booking.getCar().getBrand() + " "
                        + booking.getCar().getName() + " has been cancelled.");
        return saved;
    }

    @Transactional(readOnly = true)
    public Booking findById(Long id) {
        return bookingRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
    }

    private void validateDocumentForApproval(Booking booking) {
        UserDocument document = booking.getUserDocument();
        LocalDate returnDate = booking.getReturnDate() == null
                ? rentalEndExclusive(booking.getPickupDate(), booking.getRentalDuration(), booking.getDurationCount())
                        .minusDays(1)
                : booking.getReturnDate();
        if (document == null) {
            if (booking.getLicenseImageUrl() == null || booking.getLicenseImageUrl().isBlank()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Customer must have a verified driving license before approval");
            }
            return;
        }
        if (!"VERIFIED".equals(document.getVerificationStatus()) || document.getExpiryDate().isBefore(returnDate)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Customer license must remain verified through the rental return date");
        }
    }

    private boolean hasApprovedOverlap(
            Long carId, LocalDateTime requestedStart, LocalDateTime requestedEnd, Long excludedBookingId) {
        return bookingRepo.findByCar_IdAndStatusOrderByCreatedAtDesc(carId, "APPROVED").stream()
                .filter(booking -> !Objects.equals(booking.getId(), excludedBookingId))
                .anyMatch(booking -> periodsOverlap(
                        requestedStart, requestedEnd, bookingStart(booking), bookingEnd(booking)));
    }

    private void validatePeriod(LocalDateTime pickupAt, LocalDateTime returnAt) {
        if (pickupAt == null || returnAt == null || !returnAt.isAfter(pickupAt)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Return time must be after pickup time");
        }
        if (pickupAt.isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pickup time must be in the future");
        }
    }

    private LocalDateTime bookingStart(Booking booking) {
        LocalTime pickupTime = parseStoredTime(booking.getTimeslot());
        return LocalDateTime.of(booking.getPickupDate(), pickupTime);
    }

    private LocalDateTime bookingEnd(Booking booking) {
        if (booking.getReturnDate() != null && booking.getReturnTime() != null) {
            return LocalDateTime.of(booking.getReturnDate(), parseStoredTime(booking.getReturnTime()));
        }
        return rentalEndExclusive(
                booking.getPickupDate(), booking.getRentalDuration(), booking.getDurationCount()).atStartOfDay();
    }

    private LocalTime parseStoredTime(String value) {
        try {
            return LocalTime.parse(value);
        } catch (DateTimeParseException | NullPointerException exception) {
            return LocalTime.MIDNIGHT;
        }
    }

    private LocalDateTime parseDateTime(LocalDate date, String time, String label) {
        if (date == null || time == null || time.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose both " + label + " date and time");
        }
        try {
            return LocalDateTime.of(date, LocalTime.parse(time));
        } catch (DateTimeParseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid " + label + " time");
        }
    }

    private int calculateDurationCount(String duration, LocalDateTime start, LocalDateTime end) {
        if (!end.isAfter(start)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Return time must be after pickup time");
        }
        long minutes = Duration.between(start, end).toMinutes();
        long unitMinutes = switch (duration) {
            case "HOURLY" -> 60;
            case "DAILY" -> 24 * 60;
            case "WEEKLY" -> 7 * 24 * 60;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported rental duration");
        };
        long count = (minutes + unitMinutes - 1) / unitMinutes;
        if (count < 1 || count > 90) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rental duration must be between 1 and 90 periods");
        }
        return Math.toIntExact(count);
    }

    private String normalizeDuration(String rentalDuration) {
        String normalized = rentalDuration == null ? "" : rentalDuration.toUpperCase(Locale.ROOT);
        if (!DURATIONS.contains(normalized)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose hourly, daily, or weekly rental");
        }
        return normalized;
    }

    private String validateRentalPeriod(String rentalDuration, int durationCount, LocalDate pickupDate) {
        String normalizedDuration = normalizeDuration(rentalDuration);
        if (durationCount < 1 || durationCount > 90) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Rental duration must be between 1 and 90");
        }
        if (pickupDate == null || pickupDate.isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pickup date must be today or later");
        }
        return normalizedDuration;
    }

    static LocalDate rentalEndExclusive(LocalDate pickupDate, String rentalDuration, int durationCount) {
        return switch (rentalDuration.toUpperCase(Locale.ROOT)) {
            case "HOURLY" -> pickupDate.plusDays((durationCount + 23L) / 24L);
            case "DAILY" -> pickupDate.plusDays(durationCount);
            case "WEEKLY" -> pickupDate.plusWeeks(durationCount);
            default -> throw new IllegalArgumentException("Unsupported rental duration: " + rentalDuration);
        };
    }

    static boolean periodsOverlap(LocalDate firstStart, LocalDate firstEnd,
            LocalDate secondStart, LocalDate secondEnd) {
        return firstStart.isBefore(secondEnd) && secondStart.isBefore(firstEnd);
    }

    private boolean periodsOverlap(
            LocalDateTime firstStart, LocalDateTime firstEnd, LocalDateTime secondStart, LocalDateTime secondEnd) {
        return firstStart.isBefore(secondEnd) && secondStart.isBefore(firstEnd);
    }
}
