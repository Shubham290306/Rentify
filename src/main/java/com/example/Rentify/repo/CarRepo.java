package com.example.Rentify.repo;

import com.example.Rentify.entity.Car;
import java.util.Optional;
import java.util.List;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface CarRepo extends JpaRepository<Car, Long> {

    long countByAvailableTrue();

    List<Car> findAllByAvailableTrue();

    List<Car> findAllByOrderByCreatedAtDesc();

    List<Car> findTop5ByOrderByCreatedAtDesc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select car from Car car where car.id = :id")
    Optional<Car> findByIdForUpdate(@Param("id") Long id);
}
