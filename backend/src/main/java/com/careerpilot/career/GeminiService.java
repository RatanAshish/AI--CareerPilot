
package com.careerpilot.career;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.HttpStatusCodeException;

import java.util.List;
import java.util.Map;

@Service
public class GeminiService {

    @Value("${gemini.api.key}")
    private String apiKey;

    private final RestClient restClient = RestClient.create();

    private final List<String> models = List.of(
    "gemini-3.8-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash-lite"
);

    public String generateResponse(String prompt) {

        HttpStatusCodeException lastError = null;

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
                    "maxOutputTokens", 1200,
                    "temperature", 0.4
            )
        );

            try {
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
                Map<?, ?> part = (Map<?, ?>) parts.get(0);
System.out.println("Used Gemini model: " + model);
                return (String) part.get("text");

            } catch (HttpStatusCodeException ex) {

                int status = ex.getStatusCode().value();
                System.out.println("Model skipped (" + status + "): " + model);

                if (status == 503 || status == 429 || status == 404) {
                    lastError = ex;
                    continue;
                }

                throw ex;
            }
        }

        throw new IllegalStateException(
            "All Gemini models are currently unavailable. Please try again later.",
            lastError
        );
    }
}
