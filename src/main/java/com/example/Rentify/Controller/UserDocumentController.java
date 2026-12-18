package com.example.Rentify.Controller;

import com.example.Rentify.dto.UserDocumentResponse;
import com.example.Rentify.entity.User;
import com.example.Rentify.service.ImageStorageService;
import com.example.Rentify.service.SessionAuthorization;
import com.example.Rentify.service.UserDocumentService;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/documents")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class UserDocumentController {

    private final SessionAuthorization authorization;
    private final UserDocumentService documentService;
    private final ImageStorageService imageStorage;

    public UserDocumentController(
            SessionAuthorization authorization,
            UserDocumentService documentService,
            ImageStorageService imageStorage) {
        this.authorization = authorization;
        this.documentService = documentService;
        this.imageStorage = imageStorage;
    }

    @GetMapping("/mine")
    public List<UserDocumentResponse> mine(HttpServletRequest request) {
        User user = authorization.requireRole(request, "USER");
        return documentService.documentsForUser(user.getId());
    }

    @PostMapping(consumes = "multipart/form-data")
    public UserDocumentResponse submit(
            HttpServletRequest request,
            @RequestParam String licenseNumber,
            @RequestParam LocalDate expiryDate,
            @RequestParam(required = false) String phone,
            @RequestParam(required = false) String address,
            @RequestParam MultipartFile licenseFront,
            @RequestParam MultipartFile licenseBack,
            @RequestParam(required = false) MultipartFile governmentId) throws IOException {
        User user = authorization.requireRole(request, "USER");
        return documentService.submit(
                user, licenseNumber, expiryDate, phone, address,
                licenseFront, licenseBack, governmentId);
    }

    @PutMapping(path = "/{documentId}", consumes = "multipart/form-data")
    public UserDocumentResponse update(
            HttpServletRequest request,
            @PathVariable Long documentId,
            @RequestParam String licenseNumber,
            @RequestParam LocalDate expiryDate,
            @RequestParam(required = false) String phone,
            @RequestParam(required = false) String address,
            @RequestParam(required = false) MultipartFile licenseFront,
            @RequestParam(required = false) MultipartFile licenseBack,
            @RequestParam(required = false) MultipartFile governmentId) throws IOException {
        User user = authorization.requireRole(request, "USER");
        return documentService.updateVerified(
                user, documentId, licenseNumber, expiryDate, phone, address,
                licenseFront, licenseBack, governmentId);
    }

    @DeleteMapping("/{documentId}")
    public void delete(HttpServletRequest request, @PathVariable Long documentId) {
        User user = authorization.requireRole(request, "USER");
        documentService.deletePending(documentId, user.getId());
    }

    @GetMapping("/{documentId}/files/{fileType}")
    public ResponseEntity<Resource> file(
            HttpServletRequest request,
            @PathVariable Long documentId,
            @PathVariable String fileType) throws IOException {
        User user = authorization.requireRole(request, "USER");
        return fileResponse(documentService.userFile(documentId, user.getId(), fileType));
    }

    private ResponseEntity<Resource> fileResponse(Path path) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore().cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(path.getFileName().toString()).build().toString())
                .contentType(imageStorage.contentType(path))
                .body(new FileSystemResource(path));
    }
}
