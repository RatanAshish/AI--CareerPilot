package com.careerpilot.resume;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ResumeAnalysisRepository extends JpaRepository<ResumeAnalysis, Long> {
    List<ResumeAnalysis> findByUserEmailOrderByCreatedAtDesc(String email);
    Optional<ResumeAnalysis> findByIdAndUserEmail(Long id, String email);
}