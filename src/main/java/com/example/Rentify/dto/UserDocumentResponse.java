package com.example.Rentify.dto;

import com.example.Rentify.entity.UserDocument;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record UserDocumentResponse(
        Long id,
        String customerName,
        String email,
        String phone,
        String address,
        String licenseNumber,
        LocalDate expiryDate,
        String verificationStatus,
        String rejectionReason,
        boolean governmentIdSubmitted,
        LocalDateTime uploadedAt,
        LocalDateTime reviewedAt) {

    public static UserDocumentResponse from(UserDocument document) {
        return new UserDocumentResponse(
                document.getId(),
                document.getUser().getName(),
                document.getUser().getEmail(),
                document.getUser().getPhone(),
                document.getUser().getAddress(),
                document.getLicenseNumber(),
                document.getExpiryDate(),
                document.getVerificationStatus(),
                document.getRejectionReason(),
                document.getGovernmentIdFilePath() != null,
                document.getUploadedAt(),
                document.getReviewedAt());
    }
}
