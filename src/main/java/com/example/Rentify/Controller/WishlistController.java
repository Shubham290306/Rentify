package com.example.Rentify.Controller;

import com.example.Rentify.dto.CarResponse;
import com.example.Rentify.entity.User;
import com.example.Rentify.service.SessionAuthorization;
import com.example.Rentify.service.WishlistService;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/wishlist")
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
public class WishlistController {

    private final SessionAuthorization authorization;
    private final WishlistService wishlistService;

    public WishlistController(SessionAuthorization authorization, WishlistService wishlistService) {
        this.authorization = authorization;
        this.wishlistService = wishlistService;
    }

    @GetMapping
    public List<CarResponse> getWishlist(HttpServletRequest request) {
        User user = authorization.requireRole(request, "USER");
        return wishlistService.getWishlist(user.getId());
    }

    @PostMapping("/{carId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void add(HttpServletRequest request, @PathVariable Long carId) {
        User user = authorization.requireRole(request, "USER");
        wishlistService.add(user, carId);
    }

    @DeleteMapping("/{carId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(HttpServletRequest request, @PathVariable Long carId) {
        User user = authorization.requireRole(request, "USER");
        wishlistService.remove(user.getId(), carId);
    }
}
