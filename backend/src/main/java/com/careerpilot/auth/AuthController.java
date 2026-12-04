
package com.careerpilot.auth;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import jakarta.validation.Valid;
import org.springframework.web.bind.MethodArgumentNotValidException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {

        try {
            User user = authService.register(
                request.name(),
                request.email(),
                request.password()
            );

            return ResponseEntity.status(HttpStatus.CREATED).body(
                Map.of(
                    "message", "Registration successful",
                    "id", user.getId(),
                    "name", user.getName(),
                    "email", user.getEmail()
                )
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(
                Map.of("error", e.getMessage())
            );
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {

        try {
            String token = authService.login(
                request.email(),
                request.password()
            );

            return ResponseEntity.ok(
                Map.of(
                    "message", "Login successful",
                    "token", token
                )
            );

        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                Map.of("error", e.getMessage())
            );
        }
    }

   
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(
            org.springframework.security.core.Authentication authentication) {

        User user = authService.getUserByEmail(authentication.getName());

        return ResponseEntity.ok(
            Map.of(
                "id", user.getId(),
                "name", user.getName(),
                "email", user.getEmail()
            )
        );
    }
@PutMapping("/me")
public ResponseEntity<?> updateCurrentUser(
        org.springframework.security.core.Authentication authentication,
        @RequestBody Map<String, String> request) {

    try {
        User user = authService.updateUserName(
            authentication.getName(),
            request.get("name")
        );

        return ResponseEntity.ok(
            Map.of(
                "id", user.getId(),
                "name", user.getName(),
                "email", user.getEmail()
            )
        );

    } catch (IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(
            Map.of("error", e.getMessage())
        );
    }
}
@GetMapping("/career-profile")
public ResponseEntity<?> getCareerProfile(
        org.springframework.security.core.Authentication authentication) {

    User user = authService.getUserByEmail(authentication.getName());

    return ResponseEntity.ok(
            Map.of(
                    "education", user.getEducation() == null ? "" : user.getEducation(),
                    "skills", user.getSkills() == null ? "" : user.getSkills(),
                    "interests", user.getInterests() == null ? "" : user.getInterests(),
                    "targetRole", user.getTargetRole() == null ? "" : user.getTargetRole()
            )
    );
}

@PutMapping("/career-profile")
public ResponseEntity<?> updateCareerProfile(
        org.springframework.security.core.Authentication authentication,
        @RequestBody Map<String, String> request) {

    authService.updateCareerProfile(
            authentication.getName(),
            request.get("education"),
            request.get("skills"),
            request.get("interests"),
            request.get("targetRole")
    );

    return ResponseEntity.ok(
            Map.of("message", "Career profile saved successfully")
    );
}
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> handleValidationErrors(
            MethodArgumentNotValidException ex) {

        String message = ex.getBindingResult()
            .getFieldErrors()
            .stream()
            .map(error -> error.getDefaultMessage())
            .findFirst()
            .orElse("Invalid request data");

        return ResponseEntity.badRequest().body(
            Map.of("error", message)
        );
    }
}
