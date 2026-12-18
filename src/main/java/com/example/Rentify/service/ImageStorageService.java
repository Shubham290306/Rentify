package com.example.Rentify.service;

import java.io.IOException;
import java.nio.file.StandardOpenOption;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ImageStorageService {

    private final Path uploadDirectory;

    public ImageStorageService(@Value("${rentify.upload-dir:uploads}") String uploadDirectory) {
        this.uploadDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize();
    }

    public String storeCarImage(MultipartFile image) throws IOException {
        return store(image, uploadDirectory);
    }

    public String storeLicenseImage(MultipartFile image) throws IOException {
        return store(image, uploadDirectory.resolve("licenses"));
    }

    public String storePrivateDocument(MultipartFile document) throws IOException {
        if (document == null || document.isEmpty()) {
            throw new IllegalArgumentException("A document file is required");
        }
        if (document.getSize() > 5 * 1024 * 1024) {
            throw new IllegalArgumentException("Document must be 5 MB or smaller");
        }

        String contentType = document.getContentType();
        byte[] contents = document.getBytes();
        String extension = privateDocumentExtension(contentType, contents);
        String filename = UUID.randomUUID() + "." + extension;
        Path directory = uploadDirectory.resolve("private-documents");
        Files.createDirectories(directory);
        Files.write(directory.resolve(filename), contents, StandardOpenOption.CREATE_NEW);
        return filename;
    }

    public void deletePrivateDocument(String filename) throws IOException {
        Path directory = uploadDirectory.resolve("private-documents");
        Path target = directory.resolve(filename).normalize();
        if (!target.getParent().equals(directory)) {
            throw new IllegalArgumentException("Invalid private document filename");
        }
        Files.deleteIfExists(target);
    }

    private String store(MultipartFile image, Path directory) throws IOException {
        if (image == null || image.isEmpty()) {
            throw new IllegalArgumentException("An image file is required");
        }
        String contentType = image.getContentType();
        if (contentType == null || !contentType.matches("image/(jpeg|png|webp)")) {
            throw new IllegalArgumentException("Upload a JPEG, PNG, or WebP image");
        }
        if (image.getSize() > 5 * 1024 * 1024) {
            throw new IllegalArgumentException("Image must be 5 MB or smaller");
        }

        String extension = switch (contentType) {
            case "image/jpeg" -> "jpg";
            case "image/png" -> "png";
            default -> "webp";
        };
        String filename = UUID.randomUUID() + "." + extension;
        Files.createDirectories(directory);
        Files.copy(image.getInputStream(), directory.resolve(filename));
        return filename;
    }

    public Path resolve(String filename) throws IOException {
        return resolveIn(uploadDirectory, filename);
    }

    public Path resolveLicense(String filename) throws IOException {
        return resolveIn(uploadDirectory.resolve("licenses"), filename);
    }

    public Path resolvePrivateDocument(String filename) throws IOException {
        return resolveIn(uploadDirectory.resolve("private-documents"), filename);
    }

    public MediaType contentType(Path path) {
        String filename = path.getFileName().toString().toLowerCase(Locale.ROOT);
        if (filename.endsWith(".jpg") || filename.endsWith(".jpeg")) return MediaType.IMAGE_JPEG;
        if (filename.endsWith(".png")) return MediaType.IMAGE_PNG;
        if (filename.endsWith(".webp")) return MediaType.parseMediaType("image/webp");
        if (filename.endsWith(".pdf")) return MediaType.APPLICATION_PDF;
        return MediaType.APPLICATION_OCTET_STREAM;
    }

    private String privateDocumentExtension(String contentType, byte[] contents) {
        if ("application/pdf".equals(contentType)
                && startsWith(contents, new byte[] {'%', 'P', 'D', 'F', '-'})) return "pdf";
        if ("image/jpeg".equals(contentType)
                && startsWith(contents, new byte[] {(byte) 0xff, (byte) 0xd8, (byte) 0xff})) return "jpg";
        if ("image/png".equals(contentType)
                && startsWith(contents, new byte[] {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10})) return "png";
        if ("image/webp".equals(contentType)
                && contents.length >= 12
                && contents[0] == 'R' && contents[1] == 'I' && contents[2] == 'F' && contents[3] == 'F'
                && contents[8] == 'W' && contents[9] == 'E' && contents[10] == 'B' && contents[11] == 'P') {
            return "webp";
        }
        throw new IllegalArgumentException("Upload a valid JPEG, PNG, WebP, or PDF document");
    }

    private boolean startsWith(byte[] contents, byte[] signature) {
        if (contents.length < signature.length) return false;
        for (int index = 0; index < signature.length; index++) {
            if (contents[index] != signature[index]) return false;
        }
        return true;
    }

    private Path resolveIn(Path directory, String filename) throws IOException {
        Path resolved = directory.resolve(filename).normalize();
        if (!resolved.getParent().equals(directory) || !Files.isRegularFile(resolved)) {
            throw new java.nio.file.NoSuchFileException(filename);
        }
        return resolved;
    }
}
