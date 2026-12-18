package com.example.Rentify.Controller;

import com.example.Rentify.dto.RazorpayPaymentFailureRequest;
import com.example.Rentify.dto.RazorpayPaymentResponse;
import com.example.Rentify.dto.RazorpayPaymentVerificationRequest;
import com.example.Rentify.dto.RazorpayOrderResponse;
import com.example.Rentify.entity.User;
import com.example.Rentify.service.RazorpayService;
import com.example.Rentify.service.SessionAuthorization;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/razorpay")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class RazorpayController {

    private final RazorpayService razorpayService;
    private final SessionAuthorization authorization;

    public RazorpayController(RazorpayService razorpayService, SessionAuthorization authorization) {
        this.razorpayService = razorpayService;
        this.authorization = authorization;
    }

    @PostMapping("/bookings/{bookingId}/order")
    public RazorpayOrderResponse createBookingOrder(
            @PathVariable Long bookingId, HttpServletRequest request) {
        User user = authorization.requireRole(request, "USER");
        return razorpayService.createOrder(bookingId, user.getId());
    }

    @PostMapping("/bookings/{bookingId}/verify")
    public RazorpayPaymentResponse verifyBookingPayment(
            @PathVariable Long bookingId,
            @RequestBody(required = false) RazorpayPaymentVerificationRequest paymentRequest,
            HttpServletRequest request) {
        User user = authorization.requireRole(request, "USER");
        return razorpayService.verifyPayment(bookingId, user.getId(), paymentRequest);
    }

    @PostMapping("/bookings/{bookingId}/failed")
    public RazorpayPaymentResponse markBookingPaymentFailed(
            @PathVariable Long bookingId,
            @RequestBody(required = false) RazorpayPaymentFailureRequest paymentRequest,
            HttpServletRequest request) {
        User user = authorization.requireRole(request, "USER");
        return razorpayService.markPaymentFailed(bookingId, user.getId(), paymentRequest);
    }
}
