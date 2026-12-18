package com.example.Rentify.service;

import com.example.Rentify.dto.CarResponse;
import com.example.Rentify.entity.Car;
import com.example.Rentify.entity.User;
import com.example.Rentify.entity.WishlistItem;
import com.example.Rentify.repo.CarRepo;
import com.example.Rentify.repo.WishlistItemRepo;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class WishlistService {

    private final WishlistItemRepo wishlistRepo;
    private final CarRepo carRepo;

    public WishlistService(WishlistItemRepo wishlistRepo, CarRepo carRepo) {
        this.wishlistRepo = wishlistRepo;
        this.carRepo = carRepo;
    }

    @Transactional(readOnly = true)
    public List<CarResponse> getWishlist(Long userId) {
        return wishlistRepo.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(item -> CarResponse.from(item.getCar()))
                .toList();
    }

    @Transactional
    public void add(User user, Long carId) {
        if (wishlistRepo.findByUserIdAndCarId(user.getId(), carId).isPresent()) return;
        Car car = carRepo.findById(carId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Car not found"));
        WishlistItem item = new WishlistItem();
        item.setUser(user);
        item.setCar(car);
        wishlistRepo.save(item);
    }

    @Transactional
    public void remove(Long userId, Long carId) {
        wishlistRepo.deleteByUserIdAndCarId(userId, carId);
    }
}
