package com.example.Rentify.repo;

import com.example.Rentify.entity.RazorpayEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface RazorpayEntityRepo extends JpaRepository<RazorpayEntity, Long> {

    @EntityGraph(attributePaths = {"booking", "booking.user"})
    Optional<RazorpayEntity> findByOrderId(String orderId);

    @EntityGraph(attributePaths = {"booking"})
    Optional<RazorpayEntity> findFirstByBooking_IdAndStatusOrderByCreatedAtDesc(Long bookingId, String status);
}
