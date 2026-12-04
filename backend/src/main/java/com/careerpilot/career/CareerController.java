package com.careerpilot.career;

import java.util.Map;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.http.ResponseEntity;

import com.careerpilot.auth.AuthService;

@RestController
@RequestMapping("/api/career")
public class CareerController {

    private final GeminiService geminiService;
    private final AuthService authService;
    private final CareerRoadmapRepository roadmapRepository;

    public CareerController(
            GeminiService geminiService,
            AuthService authService,
            CareerRoadmapRepository roadmapRepository) {

        this.geminiService = geminiService;
        this.authService = authService;
        this.roadmapRepository = roadmapRepository;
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

    String roadmapText = geminiService.generateResponse(prompt);

    String email = SecurityContextHolder.getContext()
            .getAuthentication().getName();

    var user = authService.getUserByEmail(email);

    CareerRoadmap roadmap = new CareerRoadmap();
    roadmap.setEducation(education);
    roadmap.setSkills(skills);
    roadmap.setInterests(interests);
    roadmap.setTargetRole(targetRole);
    roadmap.setRoadmapText(roadmapText);
    roadmap.setUser(user);

    roadmapRepository.save(roadmap);

    return roadmapText;
}
@GetMapping("/history")
public List<CareerRoadmapResponse> getRoadmapHistory() {

    String email = SecurityContextHolder.getContext()
            .getAuthentication().getName();

    List<CareerRoadmap> roadmaps =
            roadmapRepository.findByUserEmailOrderByCreatedAtDesc(email);

    return roadmaps.stream()
            .map(roadmap -> new CareerRoadmapResponse(
                    roadmap.getId(),
                    roadmap.getEducation(),
                    roadmap.getSkills(),
                    roadmap.getInterests(),
                    roadmap.getTargetRole(),
                    roadmap.getRoadmapText(),
                    roadmap.getCreatedAt()
            ))
            .toList();
}
@DeleteMapping("/history/{id}")
public ResponseEntity<?> deleteRoadmap(@PathVariable Long id) {

    String email = SecurityContextHolder.getContext()
            .getAuthentication().getName();

    var roadmap = roadmapRepository.findByIdAndUserEmail(id, email);

    if (roadmap.isEmpty()) {
        return ResponseEntity.notFound().build();
    }

    roadmapRepository.delete(roadmap.get());

    return ResponseEntity.ok(
            Map.of("message", "Roadmap deleted successfully")
    );
}
}