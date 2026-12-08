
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
                    "message", "OTP sent to your email. Please enter it to verify your account.",
                    "requiresVerification", true,
                    "id", user.getId(),
                    "name", user.getName(),
                    "email", user.getEmail()
                )
            );

        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(
                Map.of("error", e.getMessage())
            );
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "Could not send verification email. Please check the email address and try again.")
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

   @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> request) {
        try {
            authService.verifyEmailOtp(
                request.getOrDefault("email", ""),
                request.getOrDefault("otp", "")
            );
            return ResponseEntity.ok(
                Map.of("message", "Email verified successfully! You can now log in.")
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> request) {
        try {
            authService.sendPasswordResetOtp(request.getOrDefault("email", ""));
            return ResponseEntity.ok(
                Map.of("message", "A 6-digit password reset OTP has been sent to your email.")
            );
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(
                Map.of("error", "Could not send reset email. Please try again.")
            );
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> request) {
        try {
            authService.resetPassword(
                request.getOrDefault("email", ""),
                request.getOrDefault("otp", ""),
                request.getOrDefault("newPassword", "")
            );
            return ResponseEntity.ok(
                Map.of("message", "Password reset successful! You can now log in with your new password.")
            );
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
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
