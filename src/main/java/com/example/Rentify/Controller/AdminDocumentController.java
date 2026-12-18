package com.example.Rentify.Controller;

import com.example.Rentify.dto.DocumentVerificationRequest;
import com.example.Rentify.dto.UserDocumentResponse;
import com.example.Rentify.service.ImageStorageService;
import com.example.Rentify.service.SessionAuthorization;
import com.example.Rentify.service.UserDocumentService;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.nio.file.Path;
import java.util.List;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/documents")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class AdminDocumentController {

    private final SessionAuthorization authorization;
    private final UserDocumentService documentService;
    private final ImageStorageService imageStorage;

    public AdminDocumentController(
            SessionAuthorization authorization,
            UserDocumentService documentService,
            ImageStorageService imageStorage) {
        this.authorization = authorization;
        this.documentService = documentService;
        this.imageStorage = imageStorage;
    }

    @GetMapping
    public List<UserDocumentResponse> documents(
            HttpServletRequest request,
            @RequestParam(defaultValue = "PENDING") String status) {
        authorization.requireRole(request, "ADMIN");
        return documentService.documentsForAdmin(status);
    }

    @PatchMapping("/{documentId}/verification")
    public UserDocumentResponse review(
            HttpServletRequest request,
            @PathVariable Long documentId,
            @RequestBody DocumentVerificationRequest review) {
        authorization.requireRole(request, "ADMIN");
        return documentService.review(documentId, review.status(), review.reason());
    }

    @GetMapping("/{documentId}/files/{fileType}")
    public ResponseEntity<Resource> file(
            HttpServletRequest request,
            @PathVariable Long documentId,
            @PathVariable String fileType) throws IOException {
        authorization.requireRole(request, "ADMIN");
        Path path = documentService.adminFile(documentId, fileType);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore().cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(path.getFileName().toString()).build().toString())
                .contentType(imageStorage.contentType(path))
                .body(new FileSystemResource(path));
    }
}
