package com.example.Rentify.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.same;

import com.example.Rentify.entity.Booking;
import com.example.Rentify.entity.Car;
import com.example.Rentify.entity.User;
import com.example.Rentify.entity.UserDocument;
import com.example.Rentify.dto.CarPeriodAvailabilityResponse;
import com.example.Rentify.repo.BookingRepo;
import com.example.Rentify.repo.CarRepo;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class BookingServiceTest {

    @Test
    void availabilityExcludesCarsWithOverlappingApprovedBookings() {
        BookingRepo bookingRepo = mock(BookingRepo.class);
        CarRepo carRepo = mock(CarRepo.class);
        BookingService service = service(bookingRepo, carRepo);
        LocalDate pickupDate = LocalDate.now().plusDays(3);
        Car bookedCar = car(1L);
        Car freeCar = car(2L);
        Booking approvedBooking = booking(bookedCar, pickupDate, "DAILY", 2);

        when(carRepo.findAllByAvailableTrue()).thenReturn(List.of(bookedCar, freeCar));
        when(bookingRepo.findByStatusOrderByCreatedAtDesc("APPROVED")).thenReturn(List.of(approvedBooking));

        assertEquals(List.of(2L), service.availableCarIds(pickupDate, "DAILY", 1));
    }

    @Test
    void carPeriodAvailabilityReturnsTheOverlappingApprovedBookingWindow() {
        BookingRepo bookingRepo = mock(BookingRepo.class);
        CarRepo carRepo = mock(CarRepo.class);
        BookingService service = service(bookingRepo, carRepo);
        LocalDate pickupDate = LocalDate.now().plusDays(3);
        LocalDateTime requestedStart = pickupDate.atTime(10, 0);
        LocalDateTime requestedEnd = pickupDate.plusDays(2).atTime(10, 0);
        Car car = car(1L);
        Booking approvedBooking = booking(car, pickupDate, "DAILY", 1);
        approvedBooking.setTimeslot("12:00");
        approvedBooking.setReturnDate(pickupDate.plusDays(1));
        approvedBooking.setReturnTime("14:00");
        Booking nonOverlappingBooking = booking(car, pickupDate.plusDays(3), "DAILY", 1);

        when(carRepo.findById(1L)).thenReturn(Optional.of(car));
        when(bookingRepo.findByCar_IdAndStatusOrderByCreatedAtDesc(1L, "APPROVED"))
                .thenReturn(List.of(approvedBooking, nonOverlappingBooking));

        CarPeriodAvailabilityResponse response = service.carAvailabilityForPeriod(
                1L, requestedStart, requestedEnd);

        assertFalse(response.available());
        assertEquals(1, response.unavailablePeriods().size());
        assertEquals(pickupDate.atTime(12, 0), response.unavailablePeriods().get(0).start());
        assertEquals(pickupDate.plusDays(1).atTime(14, 0), response.unavailablePeriods().get(0).end());
    }

    @Test
    void bookingCreationRejectsOverlappingApprovedBookings() {
        BookingRepo bookingRepo = mock(BookingRepo.class);
        CarRepo carRepo = mock(CarRepo.class);
        UserDocumentService documentService = mock(UserDocumentService.class);
        BookingService service = new BookingService(
                bookingRepo, carRepo, documentService, mock(EmailService.class));
        LocalDate pickupDate = LocalDate.now().plusDays(3);
        Car car = car(1L);
        Booking approvedBooking = booking(car, pickupDate, "WEEKLY", 1);
        approvedBooking.setId(8L);
        when(carRepo.findByIdForUpdate(1L)).thenReturn(Optional.of(car));
        when(bookingRepo.findByCar_IdAndStatusOrderByCreatedAtDesc(1L, "APPROVED"))
                .thenReturn(List.of(approvedBooking));
        UserDocument document = verifiedDocument();
        when(documentService.verifiedDocumentForRental(2L, pickupDate.plusDays(2))).thenReturn(document);

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.create(user(), 1L, "DAILY", pickupDate, "10:00",
                        pickupDate.plusDays(2), "10:00", ""));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(bookingRepo, never()).save(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void approvingARequestRejectsAnExistingApprovedOverlap() {
        BookingRepo bookingRepo = mock(BookingRepo.class);
        CarRepo carRepo = mock(CarRepo.class);
        BookingService service = service(bookingRepo, carRepo);
        LocalDate pickupDate = LocalDate.now().plusDays(3);
        Car car = car(1L);
        Booking pendingBooking = booking(car, pickupDate, "DAILY", 2);
        pendingBooking.setId(9L);
        pendingBooking.setStatus("PENDING");
        Booking approvedBooking = booking(car, pickupDate.plusDays(1), "DAILY", 1);
        approvedBooking.setId(10L);
        when(bookingRepo.findById(9L)).thenReturn(Optional.of(pendingBooking));
        when(carRepo.findByIdForUpdate(1L)).thenReturn(Optional.of(car));
        when(bookingRepo.findByCar_IdAndStatusOrderByCreatedAtDesc(1L, "APPROVED"))
                .thenReturn(List.of(approvedBooking));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.updateStatus(9L, "APPROVED", null));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(bookingRepo, never()).save(pendingBooking);
    }

    @Test
    void bookingTotalUsesServerRateAndRoundsUpPartialRentalPeriods() {
        BookingRepo bookingRepo = mock(BookingRepo.class);
        CarRepo carRepo = mock(CarRepo.class);
        UserDocumentService documentService = mock(UserDocumentService.class);
        BookingService service = new BookingService(
                bookingRepo, carRepo, documentService, mock(EmailService.class));
        LocalDate pickupDate = LocalDate.now().plusDays(3);
        Car car = car(1L);
        car.setDailyRate(new BigDecimal("500.00"));
        when(documentService.verifiedDocumentForRental(2L, pickupDate.plusDays(1)))
                .thenReturn(verifiedDocument());
        when(carRepo.findByIdForUpdate(1L)).thenReturn(Optional.of(car));
        when(bookingRepo.findByCar_IdAndStatusOrderByCreatedAtDesc(1L, "APPROVED")).thenReturn(List.of());
        when(bookingRepo.save(org.mockito.ArgumentMatchers.any()))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Booking created = service.create(user(), 1L, "DAILY", pickupDate, "10:00",
                pickupDate.plusDays(1), "11:00", "");

        assertEquals(2, created.getDurationCount());
        assertEquals(new BigDecimal("1000.00"), created.getTotalPrice());
        assertEquals("PENDING", created.getStatus());
        assertEquals(pickupDate.plusDays(1), created.getReturnDate());
    }

    @Test
    void customerCannotCancelAnotherUsersBooking() {
        BookingRepo bookingRepo = mock(BookingRepo.class);
        CarRepo carRepo = mock(CarRepo.class);
        BookingService service = service(bookingRepo, carRepo);
        Booking booking = booking(car(1L), LocalDate.now().plusDays(3), "DAILY", 1);
        booking.setId(5L);
        User owner = user();
        owner.setId(7L);
        booking.setUser(owner);
        when(bookingRepo.findById(5L)).thenReturn(Optional.of(booking));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.cancel(5L, 2L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(bookingRepo, never()).save(same(booking));
    }

    @Test
    void adjacentDateRangesDoNotOverlapAndHourlyPeriodsRoundUpToWholeDays() {
        LocalDate start = LocalDate.of(2026, 4, 10);
        LocalDate end = BookingService.rentalEndExclusive(start, "DAILY", 1);

        assertFalse(BookingService.periodsOverlap(start, end, end, end.plusDays(1)));
        assertTrue(BookingService.periodsOverlap(start, end, start, start.plusDays(1)));
        assertEquals(start.plusDays(1), BookingService.rentalEndExclusive(start, "HOURLY", 1));
        assertEquals(start.plusDays(2), BookingService.rentalEndExclusive(start, "HOURLY", 25));
    }

    private static Car car(Long id) {
        Car car = new Car();
        car.setId(id);
        car.setAvailable(true);
        return car;
    }

    private static Booking booking(Car car, LocalDate pickupDate, String duration, int count) {
        Booking booking = new Booking();
        booking.setCar(car);
        booking.setPickupDate(pickupDate);
        booking.setRentalDuration(duration);
        booking.setDurationCount(count);
        booking.setStatus("APPROVED");
        return booking;
    }

    private static BookingService service(BookingRepo bookingRepo, CarRepo carRepo) {
        return new BookingService(
                bookingRepo, carRepo, mock(UserDocumentService.class), mock(EmailService.class));
    }

    private static User user() {
        User user = new User();
        user.setId(2L);
        user.setEmail("customer@example.com");
        return user;
    }

    private static UserDocument verifiedDocument() {
        UserDocument document = new UserDocument();
        document.setLicenseNumber("DL123");
        document.setExpiryDate(LocalDate.now().plusYears(2));
        document.setVerificationStatus("VERIFIED");
        return document;
    }

}
