package com.example.Rentify.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.io.IOException;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

class ImageStorageServiceTest {

    @TempDir
    Path temporaryDirectory;

    @Test
    void storesPdfDocumentsOutsidePublicCarMediaDirectory() throws IOException {
        ImageStorageService storage = new ImageStorageService(temporaryDirectory.toString());
        MockMultipartFile document = new MockMultipartFile(
                "document", "license.pdf", "application/pdf", "%PDF-1.7\nprivate".getBytes());

        String filename = storage.storePrivateDocument(document);
        Path stored = storage.resolvePrivateDocument(filename);

        assertEquals("private-documents", stored.getParent().getFileName().toString());
        assertEquals("application/pdf", storage.contentType(stored).toString());
        assertThrows(IOException.class, () -> storage.resolve(filename));
    }

    @Test
    void rejectsContentWhoseSignatureDoesNotMatchItsDeclaredType() {
        ImageStorageService storage = new ImageStorageService(temporaryDirectory.toString());
        MockMultipartFile document = new MockMultipartFile(
                "document", "license.pdf", "application/pdf", "not a pdf".getBytes());

        assertThrows(IllegalArgumentException.class, () -> storage.storePrivateDocument(document));
    }
}
