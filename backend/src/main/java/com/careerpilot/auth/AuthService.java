package com.careerpilot.auth;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = new BCryptPasswordEncoder();
        this.jwtService = jwtService;
    }

    public User register(String name, String email, String password) {

        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email is already registered");
        }

        String hashedPassword = passwordEncoder.encode(password);

        User user = new User(name, email, hashedPassword);

        return userRepository.save(user);
    }

    public String login(String email, String password) {

        User user = userRepository.findByEmail(email)
            .orElseThrow(() ->
                new IllegalArgumentException("Invalid email or password")
            );

        if (!passwordEncoder.matches(password, user.getPassword())) {
            throw new IllegalArgumentException("Invalid email or password");
        }

        return jwtService.generateToken(user);
    }

    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
            .orElseThrow(() ->
                new IllegalArgumentException("User not found")
            );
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
}
