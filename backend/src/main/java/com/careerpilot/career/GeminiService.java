package com.careerpilot.career;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    private final RestClient restClient;

    private final List<String> models = List.of(
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
        "gemini-3.6-flash"
    );

    public GeminiService() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);
        factory.setReadTimeout(30_000);
        this.restClient = RestClient.builder()
                .requestFactory(factory)
                .build();
    }

    public String generateResponse(String prompt) {

        Exception lastError = null;

        for (String model : models) {

            String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                    + model + ":generateContent";

            Map<String, Object> request = Map.of(
                "contents", List.of(
                    Map.of(
                        "parts", List.of(
                            Map.of("text", prompt)
                        )
                    )
                ),
                "generationConfig", Map.of(
                    "maxOutputTokens", 4096,
                    "thinkingConfig", Map.of("thinkingLevel", "MINIMAL")
                )
            );

            try {
                long start = System.currentTimeMillis();

                Map<?, ?> response = restClient.post()
                        .uri(url)
                        .header("x-goog-api-key", apiKey)
                        .body(request)
                        .retrieve()
                        .body(Map.class);

                List<?> candidates = (List<?>) response.get("candidates");
                Map<?, ?> candidate = (Map<?, ?>) candidates.get(0);
                Map<?, ?> content = (Map<?, ?>) candidate.get("content");
                List<?> parts = (List<?>) content.get("parts");
                StringBuilder fullText = new StringBuilder();
                for (Object p : parts) {
                    if (p instanceof Map<?, ?> partMap) {
                        if (Boolean.TRUE.equals(partMap.get("thought"))) {
                            continue;
                        }
                        Object text = partMap.get("text");
                        if (text != null) {
                            fullText.append(text.toString());
                        }
                    }
                }

                long elapsed = System.currentTimeMillis() - start;
                System.out.println("Used Gemini model: " + model + " (" + elapsed + " ms)");

                return fullText.toString();
            } catch (HttpStatusCodeException ex) {
                int status = ex.getStatusCode().value();
                System.out.println("Model skipped (" + status + "): " + model);

                if (status == 503 || status == 429 || status == 404) {
                    lastError = ex;
                    continue;
                }

                throw ex;
            } catch (Exception ex) {
                System.out.println("Model failed (" + ex.getMessage() + "): " + model);
                lastError = ex;
            }
        }

        throw new IllegalStateException(
            "All Gemini models are currently unavailable. Please try again later.",
            lastError
        );
    }
}