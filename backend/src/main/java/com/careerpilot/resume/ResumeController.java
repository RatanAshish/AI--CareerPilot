package com.careerpilot.resume;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.careerpilot.auth.AuthService;
import com.careerpilot.career.GeminiService;

@RestController
@RequestMapping("/api/resume")
public class ResumeController {

    private final GeminiService geminiService;
    private final AuthService authService;
    private final ResumeAnalysisRepository resumeAnalysisRepository;

    public ResumeController(
            GeminiService geminiService,
            AuthService authService,
            ResumeAnalysisRepository resumeAnalysisRepository) {
        this.geminiService = geminiService;
        this.authService = authService;
        this.resumeAnalysisRepository = resumeAnalysisRepository;
    }

    @PostMapping("/analyze")
    public ResponseEntity<?> analyzeResume(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "targetRole", required = false, defaultValue = "") String targetRole) {

        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Please upload a PDF resume."));
        }

        String fileName = file.getOriginalFilename();
        if (fileName == null || !fileName.toLowerCase().endsWith(".pdf")) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Only PDF files are supported."));
        }

        String resumeText;
        try (PDDocument document = Loader.loadPDF(file.getBytes())) {
            PDFTextStripper stripper = new PDFTextStripper();
            resumeText = stripper.getText(document);
        } catch (IOException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Could not read the PDF file."));
        }

        if (resumeText == null || resumeText.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "No readable text found in PDF. Please upload a text-based PDF."));
        }

        String savedRole = targetRole.isBlank() ? "General Role" : targetRole.trim();
        String roleContext = targetRole.isBlank()
                ? "Not specified (analyze generally for software/campus placements)"
                : targetRole.trim();

        String prompt = """
                Act as an expert technical recruiter and ATS resume reviewer.

                Analyze the following student resume for this Target Job Role: %s

                Provide a clear, structured review in Markdown with these sections:
                1. **ATS Score (out of 100)** with a 2-line explanation.
                2. **Key Strengths** (what already looks strong).
                3. **Missing Skills & ATS Keywords** (important skills/keywords to add).
                4. **Resume & Bullet-Point Improvements** (concrete suggestions to rewrite weak points).
                5. **Top 3 Actionable Next Steps**.

                Keep the feedback practical, honest, and easy to follow.

                Resume Text:
                %s
                """.formatted(roleContext, resumeText);

        String analysis = geminiService.generateResponse(prompt);

        String email = SecurityContextHolder.getContext()
                .getAuthentication().getName();
        var user = authService.getUserByEmail(email);

        ResumeAnalysis record = new ResumeAnalysis();
        record.setFileName(fileName);
        record.setTargetRole(savedRole);
        record.setAnalysisText(analysis);
        record.setUser(user);
        resumeAnalysisRepository.save(record);

        return ResponseEntity.ok(Map.of(
                "id", record.getId(),
                "fileName", fileName,
                "targetRole", savedRole,
                "analysis", analysis
        ));
    }

    @GetMapping("/history")
    public ResponseEntity<?> getResumeHistory() {
        String email = SecurityContextHolder.getContext()
                .getAuthentication().getName();

        var history = resumeAnalysisRepository.findByUserEmailOrderByCreatedAtDesc(email)
                .stream()
                .map(item -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", item.getId());
                    row.put("fileName", item.getFileName());
                    row.put("targetRole", item.getTargetRole());
                    row.put("analysisText", item.getAnalysisText());
                    row.put("createdAt", item.getCreatedAt());
                    return row;
                })
                .toList();

        return ResponseEntity.ok(history);
    }

    @DeleteMapping("/history/{id}")
    public ResponseEntity<?> deleteResumeHistory(@PathVariable Long id) {
        String email = SecurityContextHolder.getContext()
                .getAuthentication().getName();

        var record = resumeAnalysisRepository.findByIdAndUserEmail(id, email);
        if (record.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        resumeAnalysisRepository.delete(record.get());

        return ResponseEntity.ok(Map.of("message", "Resume analysis deleted successfully"));
    }
}