package com.example.Rentify.dto;

public record RazorpayPaymentFailureRequest(
        String orderId,
        String paymentId) {
}
