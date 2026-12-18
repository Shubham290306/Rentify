package com.example.Rentify.Controller;

import com.example.Rentify.service.ImageStorageService;
import java.io.IOException;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/media")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class MediaController {

    private final ImageStorageService imageStorage;

    public MediaController(ImageStorageService imageStorage) {
        this.imageStorage = imageStorage;
    }

    @GetMapping("/{filename}")
    public ResponseEntity<Resource> getCarImage(@PathVariable String filename) throws IOException {
        try {
            var path = imageStorage.resolve(filename);
            MediaType contentType = imageStorage.contentType(path);
            if (!contentType.getType().equals("image")) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found");
            }
            return ResponseEntity.ok().contentType(contentType).body(new FileSystemResource(path));
        } catch (java.nio.file.NoSuchFileException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found");
        }
    }
}
