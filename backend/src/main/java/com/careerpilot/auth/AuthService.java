package com.careerpilot.auth;

import java.security.SecureRandom;
import java.time.LocalDateTime;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailService emailService;
    private final SecureRandom secureRandom = new SecureRandom();

    public AuthService(
            UserRepository userRepository,
            JwtService jwtService,
            EmailService emailService) {
        this.userRepository = userRepository;
        this.passwordEncoder = new BCryptPasswordEncoder();
        this.jwtService = jwtService;
        this.emailService = emailService;
    }

    private String generateSixDigitOtp() {
        return String.valueOf(100000 + secureRandom.nextInt(900000));
    }

    public User register(String name, String email, String password) {
        String normalizedEmail = email.trim().toLowerCase();
        String otp = generateSixDigitOtp();
        if (!isTrustedEmail(normalizedEmail)) {
   throw new IllegalArgumentException("Temporary emails are not allowed. Please use Gmail, Outlook, Yahoo, iCloud, or your college email.");
}

        var existingOpt = userRepository.findByEmail(normalizedEmail);
        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            if (!Boolean.FALSE.equals(existing.getEmailVerified())) {
                throw new IllegalArgumentException("Email is already registered");
            }
            // Unverified account: refresh details and resend OTP
            existing.setName(name.trim());
            existing.setPassword(passwordEncoder.encode(password));
            existing.setOtpCode(otp);
            existing.setOtpExpiresAt(LocalDateTime.now().plusMinutes(10));
            userRepository.save(existing);
            emailService.sendOtpEmail(normalizedEmail, existing.getName(), otp, "verify");
            return existing;
        }

        String hashedPassword = passwordEncoder.encode(password);
        User user = new User(name.trim(), normalizedEmail, hashedPassword);
        user.setEmailVerified(false);
        user.setOtpCode(otp);
        user.setOtpExpiresAt(LocalDateTime.now().plusMinutes(10));

        User saved = userRepository.save(user);
        emailService.sendOtpEmail(normalizedEmail, saved.getName(), otp, "verify");
        return saved;
    }

    public void verifyEmailOtp(String email, String otp) {
        String normalizedEmail = email.trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("Account not found"));

        if (user.getOtpCode() == null || !user.getOtpCode().equals(otp.trim())) {
            throw new IllegalArgumentException("Invalid OTP code");
        }

        if (user.getOtpExpiresAt() == null || user.getOtpExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("OTP has expired. Please register again to get a new code.");
        }

        user.setEmailVerified(true);
        user.setOtpCode(null);
        user.setOtpExpiresAt(null);
        userRepository.save(user);
    }

    public String login(String email, String password) {
        String normalizedEmail = email.trim().toLowerCase();

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("Invalid email or password"));

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        if (Boolean.FALSE.equals(user.getEmailVerified())) {
            throw new IllegalArgumentException("Please verify your email with the OTP sent to your inbox first.");
        }

        return jwtService.generateToken(user);
    }

    public void sendPasswordResetOtp(String email) {
        String normalizedEmail = email.trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("No account found with this email"));

        String otp = generateSixDigitOtp();
        user.setOtpCode(otp);
        user.setOtpExpiresAt(LocalDateTime.now().plusMinutes(10));
        userRepository.save(user);

        emailService.sendOtpEmail(normalizedEmail, user.getName(), otp, "reset");
    }

    public void resetPassword(String email, String otp, String newPassword) {
        if (newPassword == null || newPassword.length() < 8) {
            throw new IllegalArgumentException("New password must be at least 8 characters");
        }

        String normalizedEmail = email.trim().toLowerCase();
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException("Account not found"));

        if (user.getOtpCode() == null || !user.getOtpCode().equals(otp.trim())) {
            throw new IllegalArgumentException("Invalid OTP code");
        }

        if (user.getOtpExpiresAt() == null || user.getOtpExpiresAt().isBefore(LocalDateTime.now())) {
            throw new IllegalArgumentException("OTP has expired. Please request a new reset code.");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setEmailVerified(true);
        user.setOtpCode(null);
        user.setOtpExpiresAt(null);
        userRepository.save(user);
    }

    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
    }

    public User updateUserName(String email, String newName) {
        if (newName == null || newName.trim().isEmpty()) {
            throw new IllegalArgumentException("Name cannot be empty");
        }

        User user = getUserByEmail(email);
        user.setName(newName.trim());

        return userRepository.save(user);
    }

    public User updateCareerProfile(
            String email,
            String education,
            String skills,
            String interests,
            String targetRole) {

        User user = getUserByEmail(email);

        user.setEducation(education);
        user.setSkills(skills);
        user.setInterests(interests);
        user.setTargetRole(targetRole);

        return userRepository.save(user);
    }
    private boolean isTrustedEmail(String email) {
        if (email == null || !email.contains("@")) {
            return false;
        }
        String domain = email.substring(email.indexOf("@") + 1).toLowerCase().trim();

        if (domain.endsWith(".ac.in") || domain.endsWith(".edu") || domain.endsWith(".edu.in")) {
            return true;
        }

        String[] allowedDomains = {
            "gmail.com", "googlemail.com",
            "outlook.com", "hotmail.com", "live.com", "msn.com",
            "yahoo.com", "yahoo.co.in", "ymail.com",
            "icloud.com", "me.com",
            "proton.me", "protonmail.com",
            "zoho.com", "zohomail.in",
            "rediffmail.com"
        };

        for (String allowed : allowedDomains) {
            if (domain.equals(allowed)) {
                return true;
            }
        }
        return false;
    }
}