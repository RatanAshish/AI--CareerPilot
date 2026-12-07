package com.careerpilot.interview;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MockInterviewRepository extends JpaRepository<MockInterview, Long> {
    List<MockInterview> findByUserEmailOrderByCreatedAtDesc(String email);
    Optional<MockInterview> findByIdAndUserEmail(Long id, String email);
}