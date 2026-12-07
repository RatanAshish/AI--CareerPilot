package com.careerpilot.jobs;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SavedJobRepository extends JpaRepository<SavedJob, Long> {
    List<SavedJob> findByUserEmailOrderBySavedAtDesc(String email);
    Optional<SavedJob> findByIdAndUserEmail(Long id, String email);
    Optional<SavedJob> findByExternalJobIdAndUserEmail(String externalJobId, String email);
}