package com.careerpilot.career;

import java.time.LocalDateTime;

public record CareerRoadmapResponse(
        Long id,
        String education,
        String skills,
        String interests,
        String targetRole,
        String roadmapText,
        LocalDateTime createdAt
) {
}