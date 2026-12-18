package com.example.Rentify.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.example.Rentify.dto.RazorpayPaymentFailureRequest;
import com.example.Rentify.dto.RazorpayPaymentVerificationRequest;
import com.example.Rentify.entity.Booking;
import com.example.Rentify.entity.RazorpayEntity;
import com.example.Rentify.entity.User;
import com.example.Rentify.repo.BookingRepo;
import com.example.Rentify.repo.RazorpayEntityRepo;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

class RazorpayServiceTest {

    private static final String KEY_ID = "rzp_test_example";
    private static final String KEY_SECRET = "test_secret_used_only_in_unit_tests";

    @Test
    void verifiesRazorpaySignatureAndMarksBookingPaid() throws Exception {
        BookingRepo bookingRepo = mock(BookingRepo.class);
        RazorpayEntityRepo paymentRepo = mock(RazorpayEntityRepo.class);
        RazorpayService service = service(bookingRepo, paymentRepo);
        Booking booking = booking(10L, 7L);
        RazorpayEntity payment = payment(booking, "order_test_123");
        String signature = signature("order_test_123", "pay_test_456");
        when(paymentRepo.findByOrderId("order_test_123")).thenReturn(Optional.of(payment));
        when(paymentRepo.save(payment)).thenReturn(payment);

        var result = service.verifyPayment(10L, 7L,
                new RazorpayPaymentVerificationRequest("order_test_123", "pay_test_456", signature));

        assertEquals("PAID", booking.getPaymentStatus());
        assertEquals("PAID", payment.getStatus());
        assertEquals("pay_test_456", payment.getPaymentId());
        assertEquals("PAID", result.paymentStatus());
        verify(bookingRepo).save(booking);
    }

    @Test
    void rejectsInvalidRazorpaySignatureWithoutMarkingBookingPaid() {
        BookingRepo bookingRepo = mock(BookingRepo.class);
        RazorpayEntityRepo paymentRepo = mock(RazorpayEntityRepo.class);
        RazorpayService service = service(bookingRepo, paymentRepo);
        Booking booking = booking(10L, 7L);
        RazorpayEntity payment = payment(booking, "order_test_123");
        when(paymentRepo.findByOrderId("order_test_123")).thenReturn(Optional.of(payment));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.verifyPayment(10L, 7L,
                        new RazorpayPaymentVerificationRequest("order_test_123", "pay_test_456", "invalid")));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        assertEquals("UNPAID", booking.getPaymentStatus());
        verify(paymentRepo, never()).save(payment);
        verify(bookingRepo, never()).save(booking);
    }

    @Test
    void recordsRazorpayFailureForTheOwnedBooking() {
        BookingRepo bookingRepo = mock(BookingRepo.class);
        RazorpayEntityRepo paymentRepo = mock(RazorpayEntityRepo.class);
        RazorpayService service = service(bookingRepo, paymentRepo);
        Booking booking = booking(10L, 7L);
        RazorpayEntity payment = payment(booking, "order_test_123");
        when(paymentRepo.findByOrderId("order_test_123")).thenReturn(Optional.of(payment));

        var result = service.markPaymentFailed(10L, 7L,
                new RazorpayPaymentFailureRequest("order_test_123", "pay_test_failed"));

        assertEquals("FAILED", booking.getPaymentStatus());
        assertEquals("FAILED", payment.getStatus());
        assertEquals("pay_test_failed", payment.getPaymentId());
        assertEquals("FAILED", result.paymentStatus());
        verify(paymentRepo).save(payment);
        verify(bookingRepo).save(booking);
    }

    @Test
    void paymentOrderCannotBeVerifiedByAnotherUser() throws Exception {
        BookingRepo bookingRepo = mock(BookingRepo.class);
        RazorpayEntityRepo paymentRepo = mock(RazorpayEntityRepo.class);
        RazorpayService service = service(bookingRepo, paymentRepo);
        Booking booking = booking(10L, 7L);
        RazorpayEntity payment = payment(booking, "order_test_123");
        when(paymentRepo.findByOrderId("order_test_123")).thenReturn(Optional.of(payment));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.verifyPayment(10L, 9L, new RazorpayPaymentVerificationRequest(
                        "order_test_123", "pay_test_456", signature("order_test_123", "pay_test_456"))));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
        verify(paymentRepo, never()).save(payment);
    }

    private static RazorpayService service(BookingRepo bookingRepo, RazorpayEntityRepo paymentRepo) {
        RazorpayService service = new RazorpayService(bookingRepo, paymentRepo);
        ReflectionTestUtils.setField(service, "keyId", KEY_ID);
        ReflectionTestUtils.setField(service, "keySecret", KEY_SECRET);
        return service;
    }

    private static Booking booking(Long bookingId, Long ownerId) {
        User user = new User();
        user.setId(ownerId);
        Booking booking = new Booking();
        booking.setId(bookingId);
        booking.setUser(user);
        booking.setPaymentStatus("UNPAID");
        booking.setStatus("PENDING");
        return booking;
    }

    private static RazorpayEntity payment(Booking booking, String orderId) {
        RazorpayEntity payment = new RazorpayEntity();
        payment.setBooking(booking);
        payment.setOrderId(orderId);
        payment.setStatus("CREATED");
        return payment;
    }

    private static String signature(String orderId, String paymentId) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(KEY_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] hash = mac.doFinal((orderId + "|" + paymentId).getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(hash);
    }
}
