package com.example.Rentify.dto;

public record RazorpayPaymentVerificationRequest(
        String razorpayOrderId,
        String razorpayPaymentId,
        String razorpaySignature) {
}
