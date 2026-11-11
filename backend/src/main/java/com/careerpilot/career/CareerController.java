package com.careerpilot.career;

import java.util.Map;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@RestController
@RequestMapping("/api/career")
public class CareerController {

    private final GeminiService geminiService;

    public CareerController(GeminiService geminiService) {
        this.geminiService = geminiService;
    }

    @PostMapping("/roadmap")
    public String generateRoadmap(@RequestBody Map<String, String> request) {

        String education = request.get("education");
        String skills = request.get("skills");
        String interests = request.get("interests");
        String targetRole = request.get("targetRole");

        String prompt = """
                Act as an expert career advisor.

                Create a personalized and practical career roadmap
                for a student with the following profile:

                Education: %s
                Technical Skills: %s
                Interests: %s
                Target Job Role: %s

                Include:
                1. Skills the student should improve.
                2. Important technologies to learn.
                3. A step-by-step learning roadmap.
                4. Practical projects to build.
                5. Interview preparation topics.
                6. A realistic 3-month action plan.

                Use simple and understandable language.
                """.formatted(education, skills, interests, targetRole);

        return geminiService.generateResponse(prompt);
    }
}
