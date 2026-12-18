package com.example.Rentify.dto;

import com.example.Rentify.entity.RazorpayEntity;

public record RazorpayOrderResponse(
        Long bookingId,
        String orderId,
        long amount,
        String currency,
        String keyId) {

    public static RazorpayOrderResponse from(RazorpayEntity payment, long amountPaise, String keyId) {
        return new RazorpayOrderResponse(
                payment.getBooking().getId(),
                payment.getOrderId(),
                amountPaise,
                payment.getCurrency(),
                keyId);
    }
}
