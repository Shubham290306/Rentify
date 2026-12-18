package com.example.Rentify.repo;

import com.example.Rentify.entity.Booking;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BookingRepo extends JpaRepository<Booking, Long> {

    @EntityGraph(attributePaths = {"car", "user", "userDocument"})
    List<Booking> findByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"car", "user", "userDocument"})
    List<Booking> findTop5ByOrderByCreatedAtDesc();

    long countByStatus(String status);

    boolean existsByCar_Id(Long carId);

    @EntityGraph(attributePaths = {"car", "user", "userDocument"})
    List<Booking> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"car", "user", "userDocument"})
    List<Booking> findByCar_IdAndStatusOrderByCreatedAtDesc(Long carId, String status);

    @EntityGraph(attributePaths = {"car", "user", "userDocument"})
    List<Booking> findByStatusOrderByCreatedAtDesc(String status);

    @Override
    @EntityGraph(attributePaths = {"car", "user", "userDocument"})
    Optional<Booking> findById(Long id);
}
