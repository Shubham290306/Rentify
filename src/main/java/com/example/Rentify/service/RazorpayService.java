package com.example.Rentify.service;

import com.example.Rentify.dto.RazorpayOrderResponse;
import com.example.Rentify.dto.RazorpayPaymentFailureRequest;
import com.example.Rentify.dto.RazorpayPaymentResponse;
import com.example.Rentify.dto.RazorpayPaymentVerificationRequest;
import com.example.Rentify.entity.Booking;
import com.example.Rentify.entity.RazorpayEntity;
import com.example.Rentify.repo.BookingRepo;
import com.example.Rentify.repo.RazorpayEntityRepo;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Objects;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RazorpayService {

    private static final String CURRENCY = "INR";
    private final BookingRepo bookingRepo;
    private final RazorpayEntityRepo paymentRepo;

    @Value("${razorpay.key-id:}")
    private String keyId;

    @Value("${razorpay.key-secret:}")
    private String keySecret;

    public RazorpayService(BookingRepo bookingRepo, RazorpayEntityRepo paymentRepo) {
        this.bookingRepo = bookingRepo;
        this.paymentRepo = paymentRepo;
    }

    @Transactional
    public RazorpayOrderResponse createOrder(Long bookingId, Long userId) {
        requireTestCredentials();
        Booking booking = getOwnedBooking(bookingId, userId);
        ensurePayable(booking);

        var existingOrder = paymentRepo.findFirstByBooking_IdAndStatusOrderByCreatedAtDesc(bookingId, "CREATED");
        if (existingOrder.isPresent()) {
            RazorpayEntity payment = existingOrder.get();
            return RazorpayOrderResponse.from(payment, toPaise(payment.getAmount()), keyId);
        }

        long amountPaise = toPaise(booking.getTotalPrice());
        try {
            JSONObject orderRequest = new JSONObject()
                    .put("amount", amountPaise)
                    .put("currency", CURRENCY)
                    .put("receipt", "rentify-" + bookingId + "-" + UUID.randomUUID().toString().substring(0, 8))
                    .put("notes", new JSONObject().put("bookingId", bookingId));
            RazorpayClient client = new RazorpayClient(keyId, keySecret);
            Order razorpayOrder = client.orders.create(orderRequest);
            String orderId = razorpayOrder.get("id");
            if (orderId == null || orderId.isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Razorpay returned an invalid order.");
            }

            RazorpayEntity payment = new RazorpayEntity();
            payment.setBooking(booking);
            payment.setOrderId(orderId);
            payment.setAmount(booking.getTotalPrice());
            payment.setCurrency(CURRENCY);
            payment.setStatus("CREATED");
            booking.setPaymentStatus("PENDING");
            bookingRepo.save(booking);
            return RazorpayOrderResponse.from(paymentRepo.save(payment), amountPaise, keyId);
        } catch (RazorpayException exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY, "Unable to create a Razorpay test order. Please try again.");
        }
    }

    @Transactional
    public RazorpayPaymentResponse verifyPayment(
            Long bookingId, Long userId, RazorpayPaymentVerificationRequest request) {
        requireTestCredentials();
        if (request == null || isBlank(request.razorpayOrderId())
                || isBlank(request.razorpayPaymentId()) || isBlank(request.razorpaySignature())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay payment details are required.");
        }

        RazorpayEntity payment = getOwnedPayment(bookingId, userId, request.razorpayOrderId());
        if (!isValidSignature(request)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay payment verification failed.");
        }
        if ("PAID".equals(payment.getStatus())
                && Objects.equals(payment.getPaymentId(), request.razorpayPaymentId())) {
            return RazorpayPaymentResponse.from(payment);
        }
        if (!"CREATED".equals(payment.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This payment order has already been completed.");
        }

        Booking booking = payment.getBooking();
        ensurePayable(booking);
        payment.setPaymentId(request.razorpayPaymentId());
        payment.setStatus("PAID");
        booking.setPaymentStatus("PAID");
        paymentRepo.save(payment);
        bookingRepo.save(booking);
        return RazorpayPaymentResponse.from(payment);
    }

    @Transactional
    public RazorpayPaymentResponse markPaymentFailed(
            Long bookingId, Long userId, RazorpayPaymentFailureRequest request) {
        requireTestCredentials();
        if (request == null || isBlank(request.orderId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Razorpay order ID is required.");
        }

        RazorpayEntity payment = getOwnedPayment(bookingId, userId, request.orderId());
        if ("FAILED".equals(payment.getStatus())) {
            return RazorpayPaymentResponse.from(payment);
        }
        if (!"CREATED".equals(payment.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This payment order has already been completed.");
        }

        Booking booking = payment.getBooking();
        ensurePayable(booking);
        payment.setPaymentId(isBlank(request.paymentId()) ? null : request.paymentId());
        payment.setStatus("FAILED");
        booking.setPaymentStatus("FAILED");
        paymentRepo.save(payment);
        bookingRepo.save(booking);
        return RazorpayPaymentResponse.from(payment);
    }

    private RazorpayEntity getOwnedPayment(Long bookingId, Long userId, String orderId) {
        RazorpayEntity payment = paymentRepo.findByOrderId(orderId.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment order not found."));
        Booking booking = payment.getBooking();
        if (!bookingId.equals(booking.getId())
                || booking.getUser() == null
                || !userId.equals(booking.getUser().getId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment order not found.");
        }
        return payment;
    }

    private Booking getOwnedBooking(Long bookingId, Long userId) {
        Booking booking = bookingRepo.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found."));
        if (booking.getUser() == null || !userId.equals(booking.getUser().getId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found.");
        }
        return booking;
    }

    private void ensurePayable(Booking booking) {
        if ("PAID".equalsIgnoreCase(booking.getPaymentStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking has already been paid.");
        }
        if ("CANCELLED".equalsIgnoreCase(booking.getStatus())
                || "REJECTED".equalsIgnoreCase(booking.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking cannot be paid.");
        }
    }

    private long toPaise(BigDecimal amount) {
        if (amount == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking has no valid amount to pay.");
        }
        try {
            long amountPaise = amount.setScale(2, RoundingMode.HALF_UP).movePointRight(2).longValueExact();
            if (amountPaise <= 0) {
                throw new ArithmeticException("Amount must be positive");
            }
            return amountPaise;
        } catch (ArithmeticException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking has no valid amount to pay.");
        }
    }

    private boolean isValidSignature(RazorpayPaymentVerificationRequest request) {
        if (!request.razorpaySignature().matches("[a-fA-F0-9]{64}")) {
            return false;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(keySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal((request.razorpayOrderId() + "|" + request.razorpayPaymentId())
                    .getBytes(StandardCharsets.UTF_8));
            byte[] actual = HexFormat.of().parseHex(request.razorpaySignature());
            return MessageDigest.isEqual(expected, actual);
        } catch (NoSuchAlgorithmException | InvalidKeyException exception) {
            throw new IllegalStateException("Razorpay signature verification is unavailable.", exception);
        }
    }

    private void requireTestCredentials() {
        if (keyId.isBlank() || keySecret.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Razorpay test credentials are not configured.");
        }
        if (!keyId.startsWith("rzp_test_")) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Only Razorpay Test Mode credentials are accepted.");
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
