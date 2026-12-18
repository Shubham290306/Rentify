package com.example.Rentify.service;

import com.example.Rentify.dto.UserDocumentResponse;
import com.example.Rentify.entity.User;
import com.example.Rentify.entity.UserDocument;
import com.example.Rentify.repo.UserDocumentRepo;
import com.example.Rentify.repo.UserRepo;
import java.io.IOException;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;

@Service
public class UserDocumentService {

    private static final Logger logger = LoggerFactory.getLogger(UserDocumentService.class);
    private final UserDocumentRepo documentRepo;
    private final UserRepo userRepo;
    private final ImageStorageService imageStorage;
    private final EmailService emailService;

    public UserDocumentService(
            UserDocumentRepo documentRepo,
            UserRepo userRepo,
            ImageStorageService imageStorage,
            EmailService emailService) {
        this.documentRepo = documentRepo;
        this.userRepo = userRepo;
        this.imageStorage = imageStorage;
        this.emailService = emailService;
    }

    @Transactional(readOnly = true)
    public List<UserDocumentResponse> documentsForUser(Long userId) {
        UserDocument latest = documentRepo.findFirstByUserIdOrderByUploadedAtDescIdDesc(userId).orElse(null);
        if (latest == null || "DELETED".equals(latest.getVerificationStatus())) return List.of();
        return List.of(UserDocumentResponse.from(latest));
    }

    @Transactional
    public UserDocumentResponse submit(
            User user,
            String licenseNumber,
            LocalDate expiryDate,
            String phone,
            String address,
            MultipartFile front,
            MultipartFile back,
            MultipartFile governmentId) throws IOException {
        String normalizedLicense = normalizeLicenseNumber(licenseNumber);
        validateExpiryDate(expiryDate);

        UserDocument latest = documentRepo.findFirstByUserIdOrderByUploadedAtDescIdDesc(user.getId()).orElse(null);
        if (latest != null && "PENDING".equals(latest.getVerificationStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A document submission is already under review");
        }
        if (latest != null
                && "VERIFIED".equals(latest.getVerificationStatus())
                && !latest.getExpiryDate().isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A valid verified license is already on file");
        }

        if (phone != null && !phone.isBlank()) user.setPhone(phone.trim());
        if (address != null) user.setAddress(address.isBlank() ? null : address.trim());
        userRepo.save(user);

        List<String> storedFiles = new ArrayList<>();
        try {
            String frontPath = imageStorage.storePrivateDocument(front);
            storedFiles.add(frontPath);
            String backPath = imageStorage.storePrivateDocument(back);
            storedFiles.add(backPath);
            String governmentIdPath = null;
            if (governmentId != null && !governmentId.isEmpty()) {
                governmentIdPath = imageStorage.storePrivateDocument(governmentId);
                storedFiles.add(governmentIdPath);
            }

            UserDocument document = new UserDocument();
            document.setUser(user);
            document.setLicenseNumber(normalizedLicense);
            document.setExpiryDate(expiryDate);
            document.setFrontFilePath(frontPath);
            document.setBackFilePath(backPath);
            document.setGovernmentIdFilePath(governmentIdPath);
            document.setVerificationStatus("PENDING");
            UserDocument saved = documentRepo.saveAndFlush(document);
            emailService.sendEmailAfterCommit(
                    user.getEmail(),
                    "Rentify document submission received",
                    "Your driving license documents have been received and are pending verification.");
            return UserDocumentResponse.from(saved);
        } catch (IOException | RuntimeException exception) {
            for (String filename : storedFiles) {
                try {
                    imageStorage.deletePrivateDocument(filename);
                } catch (IOException cleanupException) {
                    exception.addSuppressed(cleanupException);
                }
            }
            throw exception;
        }
    }

    @Transactional
    public UserDocumentResponse updateVerified(
            User user,
            Long documentId,
            String licenseNumber,
            LocalDate expiryDate,
            String phone,
            String address,
            MultipartFile front,
            MultipartFile back,
            MultipartFile governmentId) throws IOException {
        UserDocument document = findDocument(documentId);
        if (!document.getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document submission not found");
        }
        requireLatestDocument(document);
        if (!"VERIFIED".equals(document.getVerificationStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only verified documents can be updated");
        }

        String normalizedLicense = normalizeLicenseNumber(licenseNumber);
        validateExpiryDate(expiryDate);

        List<String> storedFiles = new ArrayList<>();
        List<String> replacedFiles = new ArrayList<>();
        try {
            if (front != null && !front.isEmpty()) {
                String filename = imageStorage.storePrivateDocument(front);
                storedFiles.add(filename);
                replacedFiles.add(document.getFrontFilePath());
                document.setFrontFilePath(filename);
            }
            if (back != null && !back.isEmpty()) {
                String filename = imageStorage.storePrivateDocument(back);
                storedFiles.add(filename);
                replacedFiles.add(document.getBackFilePath());
                document.setBackFilePath(filename);
            }
            if (governmentId != null && !governmentId.isEmpty()) {
                String filename = imageStorage.storePrivateDocument(governmentId);
                storedFiles.add(filename);
                replacedFiles.add(document.getGovernmentIdFilePath());
                document.setGovernmentIdFilePath(filename);
            }

            document.setLicenseNumber(normalizedLicense);
            document.setExpiryDate(expiryDate);
            document.setUploadedAt(LocalDateTime.now());
            if (phone != null && !phone.isBlank()) user.setPhone(phone.trim());
            if (address != null) user.setAddress(address.isBlank() ? null : address.trim());
            userRepo.save(user);
            UserDocument saved = documentRepo.saveAndFlush(document);
            deleteReplacedFilesAfterCommit(replacedFiles);
            return UserDocumentResponse.from(saved);
        } catch (IOException | RuntimeException exception) {
            for (String filename : storedFiles) {
                try {
                    imageStorage.deletePrivateDocument(filename);
                } catch (IOException cleanupException) {
                    exception.addSuppressed(cleanupException);
                }
            }
            throw exception;
        }
    }

    @Transactional
    public void deletePending(Long documentId, Long ownerId) {
        UserDocument document = findDocument(documentId);
        if (!document.getUser().getId().equals(ownerId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document submission not found");
        }
        requireLatestDocument(document);
        if (!"PENDING".equals(document.getVerificationStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending documents can be deleted");
        }
        document.setVerificationStatus("DELETED");
        documentRepo.save(document);
        List<String> filesToDelete = new ArrayList<>();
        filesToDelete.add(document.getFrontFilePath());
        filesToDelete.add(document.getBackFilePath());
        filesToDelete.add(document.getGovernmentIdFilePath());
        deleteReplacedFilesAfterCommit(filesToDelete);
    }

    @Transactional(readOnly = true)
    public List<UserDocumentResponse> documentsForAdmin(String status) {
        String normalizedStatus = status == null ? "PENDING" : status.trim().toUpperCase(Locale.ROOT);
        List<UserDocument> documents;
        if ("ALL".equals(normalizedStatus)) {
            documents = documentRepo.findAllByOrderByUploadedAtDescIdDesc().stream()
                    .filter(document -> !"DELETED".equals(document.getVerificationStatus()))
                    .toList();
        } else if (List.of("PENDING", "VERIFIED", "REJECTED").contains(normalizedStatus)) {
            documents = documentRepo.findByVerificationStatusOrderByUploadedAtDescIdDesc(normalizedStatus);
        } else {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported document status filter");
        }
        return documents.stream().map(UserDocumentResponse::from).toList();
    }

    @Transactional
    public UserDocumentResponse review(Long documentId, String status, String reason) {
        UserDocument document = documentRepo.findById(documentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document submission not found"));
        if (!"PENDING".equals(document.getVerificationStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending documents can be reviewed");
        }

        String normalizedStatus = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);
        if (!List.of("VERIFIED", "REJECTED").contains(normalizedStatus)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be VERIFIED or REJECTED");
        }
        String normalizedReason = reason == null ? "" : reason.trim();
        if ("REJECTED".equals(normalizedStatus) && normalizedReason.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A reason is required when rejecting documents");
        }
        if (normalizedReason.length() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Review reason must be 1000 characters or fewer");
        }

        document.setVerificationStatus(normalizedStatus);
        document.setRejectionReason("REJECTED".equals(normalizedStatus) ? normalizedReason : null);
        document.setReviewedAt(LocalDateTime.now());
        UserDocument saved = documentRepo.save(document);
        String subject = "Rentify driving license " + normalizedStatus.toLowerCase(Locale.ROOT);
        String body = "Your driving license verification status is " + normalizedStatus + ".";
        if ("REJECTED".equals(normalizedStatus)) {
            body += "\nReview reason: " + normalizedReason;
        }
        emailService.sendEmailAfterCommit(document.getUser().getEmail(), subject, body);
        return UserDocumentResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public boolean hasCurrentVerifiedDocument(Long userId) {
        return documentRepo.findFirstByUserIdOrderByUploadedAtDescIdDesc(userId)
                .filter(document -> "VERIFIED".equals(document.getVerificationStatus()))
                .filter(document -> !document.getExpiryDate().isBefore(LocalDate.now()))
                .isPresent();
    }

    @Transactional(readOnly = true)
    public UserDocument verifiedDocumentForRental(Long userId, LocalDate returnDate) {
        UserDocument document = documentRepo.findFirstByUserIdOrderByUploadedAtDescIdDesc(userId)
                .filter(value -> "VERIFIED".equals(value.getVerificationStatus()))
                .filter(value -> !value.getExpiryDate().isBefore(returnDate))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "A verified driving license valid through the return date is required"));
        return document;
    }

    @Transactional(readOnly = true)
    public Path userFile(Long documentId, Long ownerId, String fileType) throws IOException {
        UserDocument document = findDocument(documentId);
        if (!document.getUser().getId().equals(ownerId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document submission not found");
        }
        if ("DELETED".equals(document.getVerificationStatus())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document submission not found");
        }
        return resolveFile(document, fileType);
    }

    @Transactional(readOnly = true)
    public Path adminFile(Long documentId, String fileType) throws IOException {
        UserDocument document = findDocument(documentId);
        if ("DELETED".equals(document.getVerificationStatus())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document submission not found");
        }
        return resolveFile(document, fileType);
    }

    private UserDocument findDocument(Long documentId) {
        return documentRepo.findById(documentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Document submission not found"));
    }

    private void requireLatestDocument(UserDocument document) {
        UserDocument latest = documentRepo
                .findFirstByUserIdOrderByUploadedAtDescIdDesc(document.getUser().getId())
                .orElse(null);
        if (latest == null || !latest.getId().equals(document.getId())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document submission not found");
        }
    }

    private String normalizeLicenseNumber(String licenseNumber) {
        String normalizedLicense = licenseNumber == null ? "" : licenseNumber.trim();
        if (normalizedLicense.isEmpty() || normalizedLicense.length() > 80) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid driving license number");
        }
        return normalizedLicense;
    }

    private void validateExpiryDate(LocalDate expiryDate) {
        if (expiryDate == null || expiryDate.isBefore(LocalDate.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Driving license must not be expired");
        }
    }

    private void deleteReplacedFilesAfterCommit(List<String> filenames) {
        List<String> filesToDelete = filenames.stream().filter(filename -> filename != null).toList();
        if (filesToDelete.isEmpty()) return;

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                for (String filename : filesToDelete) {
                    try {
                        imageStorage.deletePrivateDocument(filename);
                    } catch (IOException exception) {
                        logger.warn("Could not remove replaced private document {}", filename, exception);
                    }
                }
            }
        });
    }

    private Path resolveFile(UserDocument document, String fileType) throws IOException {
        String filename = switch (fileType == null ? "" : fileType.toUpperCase(Locale.ROOT)) {
            case "FRONT" -> document.getFrontFilePath();
            case "BACK" -> document.getBackFilePath();
            case "GOVERNMENT_ID" -> document.getGovernmentIdFilePath();
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unsupported document type");
        };
        if (filename == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document file not found");
        }
        try {
            return imageStorage.resolvePrivateDocument(filename);
        } catch (java.nio.file.NoSuchFileException exception) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Document file not found");
        }
    }
}
