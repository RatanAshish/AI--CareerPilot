package com.careerpilot.resume;

import java.io.IOException;
import java.util.Map;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.careerpilot.career.GeminiService;

@RestController
@RequestMapping("/api/resume")
public class ResumeController {

    private final GeminiService geminiService;

    public ResumeController(GeminiService geminiService) {
        this.geminiService = geminiService;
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

        String roleContext = targetRole.isBlank()
                ? "Not specified (analyze generally for software/campus placements)"
                : targetRole;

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

        return ResponseEntity.ok(Map.of(
                "fileName", fileName,
                "analysis", analysis
        ));
    }
}