package com.careerpilot.career;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CareerRoadmapRepository
        extends JpaRepository<CareerRoadmap, Long> {

    List<CareerRoadmap> findByUserEmailOrderByCreatedAtDesc(String email);

    Optional<CareerRoadmap> findByIdAndUserEmail(Long id, String email);
}