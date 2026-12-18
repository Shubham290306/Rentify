package com.example.Rentify.repo;

import com.example.Rentify.entity.UserDocument;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserDocumentRepo extends JpaRepository<UserDocument, Long> {

    @EntityGraph(attributePaths = "user")
    List<UserDocument> findByUserIdOrderByUploadedAtDescIdDesc(Long userId);

    @EntityGraph(attributePaths = "user")
    List<UserDocument> findAllByOrderByUploadedAtDescIdDesc();

    @EntityGraph(attributePaths = "user")
    List<UserDocument> findByVerificationStatusOrderByUploadedAtDescIdDesc(String verificationStatus);

    Optional<UserDocument> findFirstByUserIdOrderByUploadedAtDescIdDesc(Long userId);
}
