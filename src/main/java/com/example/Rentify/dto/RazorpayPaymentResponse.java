package com.example.Rentify.dto;

import com.example.Rentify.entity.RazorpayEntity;
import java.math.BigDecimal;

public record RazorpayPaymentResponse(
        Long bookingId,
        String orderId,
        String paymentId,
        BigDecimal amount,
        String currency,
        String status,
        String paymentStatus) {

    public static RazorpayPaymentResponse from(RazorpayEntity payment) {
        return new RazorpayPaymentResponse(
                payment.getBooking().getId(),
                payment.getOrderId(),
                payment.getPaymentId(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getStatus(),
                payment.getBooking().getPaymentStatus());
    }
}
