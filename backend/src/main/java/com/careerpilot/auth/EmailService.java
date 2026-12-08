package com.careerpilot.auth;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class EmailService {

    @Value("${brevo.api.key:}")
    private String brevoApiKey;

    @Value("${brevo.sender.email:}")
    private String senderEmail;

    private final RestClient restClient;

    public EmailService() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5_000);
        factory.setReadTimeout(10_000);
        this.restClient = RestClient.builder().requestFactory(factory).build();
    }

    public void sendOtpEmail(String toEmail, String toName, String otp, String purpose) {
        if (brevoApiKey == null || brevoApiKey.isBlank() || senderEmail == null || senderEmail.isBlank()) {
            throw new IllegalStateException("Email service is not configured. Please set BREVO_API_KEY and BREVO_SENDER_EMAIL.");
        }

        String subject = "verify".equals(purpose)
                ? "AI CareerPilot — Verify your email (" + otp + ")"
                : "AI CareerPilot — Password Reset OTP (" + otp + ")";

        String heading = "verify".equals(purpose)
                ? "Verify your AI CareerPilot account"
                : "Reset your AI CareerPilot password";

        String html = """
                <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
                  <h2 style="color: #0f172a; margin-top: 0;">%s</h2>
                  <p style="color: #475569; font-size: 14px;">Hi %s,</p>
                  <p style="color: #475569; font-size: 14px;">Use the 6-digit verification code below. It expires in <strong>10 minutes</strong>.</p>
                  <div style="font-size: 30px; font-weight: 700; letter-spacing: 6px; color: #4f46e5; background: #eef2ff; padding: 14px; text-align: center; border-radius: 8px; margin: 20px 0;">
                    %s
                  </div>
                  <p style="color: #94a3b8; font-size: 12px;">If you did not request this, you can safely ignore this email.</p>
                </div>
                """.formatted(heading, (toName != null && !toName.isBlank()) ? toName : "there", otp);

        Map<String, Object> body = Map.of(
                "sender", Map.of("name", "AI CareerPilot", "email", senderEmail.trim()),
                "to", List.of(Map.of("email", toEmail.trim(), "name", toName != null ? toName : "")),
                "subject", subject,
                "htmlContent", html
        );

        restClient.post()
                .uri("https://api.brevo.com/v3/smtp/email")
                .header("api-key", brevoApiKey.trim())
                .header("accept", "application/json")
                .header("content-type", "application/json")
                .body(body)
                .retrieve()
                .toBodilessEntity();
    }
}