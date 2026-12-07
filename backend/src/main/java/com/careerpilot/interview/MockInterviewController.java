package com.careerpilot.interview;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.careerpilot.auth.AuthService;
import com.careerpilot.career.GeminiService;

@RestController
@RequestMapping("/api/interview")
public class MockInterviewController {

    private final GeminiService geminiService;
    private final AuthService authService;
    private final MockInterviewRepository mockInterviewRepository;

    public MockInterviewController(
            GeminiService geminiService,
            AuthService authService,
            MockInterviewRepository mockInterviewRepository) {
        this.geminiService = geminiService;
        this.authService = authService;
        this.mockInterviewRepository = mockInterviewRepository;
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generateQuestions(@RequestBody Map<String, String> request) {
        String targetRole = request.getOrDefault("targetRole", "").trim();
        String interviewType = request.getOrDefault("interviewType", "Technical").trim();
        String difficulty = request.getOrDefault("difficulty", "Medium").trim();

        if (targetRole.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Please enter a target job role."));
        }

        String prompt = """
                Act as an experienced technical and HR interviewer.

                Generate exactly 5 realistic %s interview questions (%s difficulty)
                for a candidate applying for the role: %s.

                Rules:
                - Output ONLY the 5 questions, numbered 1. to 5., one per line.
                - Do NOT include any intro, outro, headings, or answers.
                - Keep each question clear, concise, and practical for campus/early-career placements.
                """.formatted(interviewType, difficulty, targetRole);

        String rawText = geminiService.generateResponse(prompt);

        List<String> questions = new ArrayList<>();
        for (String line : rawText.split("\\r?\\n")) {
            String cleaned = line.trim().replaceFirst("^(\\d+[.)]|[-*])\\s*", "").trim();
            if (!cleaned.isEmpty()) {
                questions.add(cleaned);
            }
        }

        if (questions.isEmpty()) {
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Could not generate interview questions. Please try again."));
        }

        if (questions.size() > 5) {
            questions = questions.subList(0, 5);
        }

        return ResponseEntity.ok(Map.of(
                "targetRole", targetRole,
                "interviewType", interviewType,
                "difficulty", difficulty,
                "questions", questions
        ));
    }

    @PostMapping("/evaluate")
    public ResponseEntity<?> evaluateAnswers(@RequestBody Map<String, Object> request) {
        String targetRole = String.valueOf(request.getOrDefault("targetRole", "General Role")).trim();
        String interviewType = String.valueOf(request.getOrDefault("interviewType", "Technical")).trim();
        String difficulty = String.valueOf(request.getOrDefault("difficulty", "Medium")).trim();

        List<?> rawQuestions = (List<?>) request.get("questions");
        List<?> rawAnswers = (List<?>) request.get("answers");

        if (rawQuestions == null || rawQuestions.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "No interview questions provided."));
        }

        StringBuilder qaBuilder = new StringBuilder();
        StringBuilder questionsBuilder = new StringBuilder();
        StringBuilder answersBuilder = new StringBuilder();

        for (int i = 0; i < rawQuestions.size(); i++) {
            String q = String.valueOf(rawQuestions.get(i));
            String a = (rawAnswers != null && i < rawAnswers.size() && rawAnswers.get(i) != null)
                    ? String.valueOf(rawAnswers.get(i)).trim()
                    : "";
            if (a.isEmpty()) {
                a = "(No answer provided)";
            }

            qaBuilder.append("Q").append(i + 1).append(": ").append(q).append("\n")
                    .append("Candidate Answer: ").append(a).append("\n\n");

            questionsBuilder.append(i + 1).append(". ").append(q).append("\n");
            answersBuilder.append(i + 1).append(". ").append(a).append("\n");
        }

        String prompt = """
                Act as a senior interviewer evaluating a mock interview.

                Target Role: %s
                Interview Type: %s
                Difficulty: %s

                Candidate Q&A:
                %s

                Provide a clear, structured evaluation in Markdown with:
                1. **Overall Interview Score (out of 100)** with a 2-line verdict.
                2. **Question-by-Question Feedback** (for Q1 to Q5: what was strong, what was missing, and a crisp 2-line ideal answer).
                3. **Top 3 Areas to Improve** before real interviews.

                Be constructive, honest, and concise.
                """.formatted(targetRole, interviewType, difficulty, qaBuilder.toString());

        String feedback = geminiService.generateResponse(prompt);

        String email = SecurityContextHolder.getContext()
                .getAuthentication().getName();
        var user = authService.getUserByEmail(email);

        MockInterview record = new MockInterview();
        record.setTargetRole(targetRole);
        record.setInterviewType(interviewType);
        record.setDifficulty(difficulty);
        record.setQuestionsText(questionsBuilder.toString());
        record.setAnswersText(answersBuilder.toString());
        record.setFeedbackText(feedback);
        record.setUser(user);
        mockInterviewRepository.save(record);

        return ResponseEntity.ok(Map.of(
                "id", record.getId(),
                "feedback", feedback
        ));
    }
    @PostMapping("/next")
    public ResponseEntity<?> nextQuestion(@RequestBody Map<String, Object> request) {
        String targetRole = String.valueOf(request.getOrDefault("targetRole", "")).trim();
        String interviewType = String.valueOf(request.getOrDefault("interviewType", "Technical")).trim();
        String difficulty = String.valueOf(request.getOrDefault("difficulty", "Medium")).trim();

        if (targetRole.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Please enter a target job role."));
        }

        List<?> history = (List<?>) request.get("history");
        int turnNumber = 1;
        StringBuilder transcript = new StringBuilder();

        if (history != null && !history.isEmpty()) {
            for (Object entry : history) {
                if (entry instanceof Map<?, ?> map) {
                    String speaker = String.valueOf(map.get("speaker"));
                    String text = String.valueOf(map.get("text"));
                    transcript.append(speaker).append(": ").append(text).append("\n");
                    if ("Interviewer".equalsIgnoreCase(speaker)) {
                        turnNumber++;
                    }
                }
            }
        }

        String prompt;
        if (transcript.isEmpty()) {
            prompt = """
                    You are a real, friendly but sharp interviewer conducting a %s mock interview
                    (%s difficulty) for the role: %s.

                    Start the interview naturally:
                    - Give a brief 1-sentence welcome.
                    - Ask your first opening question (short, clear, realistic).
                    - Do NOT give any hints, answers, or bullet lists. Keep it under 45 words.
                    """.formatted(interviewType, difficulty, targetRole);
        } else {
            prompt = """
                    You are a real interviewer conducting a %s mock interview (%s difficulty)
                    for the role: %s. This is question #%d.

                    Conversation so far:
                    %s

                    Respond naturally like a real interviewer:
                    - Briefly react to the candidate's last answer in 1 short sentence.
                    - Then ask ONE sharp follow-up question based on what they said (or move to the next relevant %s topic if already probed).
                    - Never reveal the answer or give a long lecture. Keep your total reply under 55 words.
                    """.formatted(interviewType, difficulty, targetRole, turnNumber, transcript.toString(), interviewType);
        }

        String nextQuestion = geminiService.generateResponse(prompt).trim();

        return ResponseEntity.ok(Map.of(
                "question", nextQuestion,
                "turnNumber", turnNumber
        ));
    }

    @GetMapping("/history")
    public ResponseEntity<?> getInterviewHistory() {
        String email = SecurityContextHolder.getContext()
                .getAuthentication().getName();

        var history = mockInterviewRepository.findByUserEmailOrderByCreatedAtDesc(email)
                .stream()
                .map(item -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", item.getId());
                    row.put("targetRole", item.getTargetRole());
                    row.put("interviewType", item.getInterviewType());
                    row.put("difficulty", item.getDifficulty());
                    row.put("feedbackText", item.getFeedbackText());
                    row.put("createdAt", item.getCreatedAt());
                    return row;
                })
                .toList();

        return ResponseEntity.ok(history);
    }

    @DeleteMapping("/history/{id}")
    public ResponseEntity<?> deleteInterviewHistory(@PathVariable Long id) {
        String email = SecurityContextHolder.getContext()
                .getAuthentication().getName();

        var record = mockInterviewRepository.findByIdAndUserEmail(id, email);
        if (record.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        mockInterviewRepository.delete(record.get());

        return ResponseEntity.ok(Map.of("message", "Mock interview deleted successfully"));
    }
}