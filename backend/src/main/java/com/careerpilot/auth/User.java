
package com.careerpilot.auth;
import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;
    @Column
private String education;

@Column
private String skills;

@Column
private String interests;

@Column
private String targetRole;
@Column
private Boolean emailVerified = true;

@Column
private String otpCode;

@Column
private LocalDateTime otpExpiresAt;

    public User() {
    }

    public User(String name, String email, String password) {
        this.name = name;
        this.email = email;
        this.password = password;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }
    public String getEducation() {
    return education;
}

public void setEducation(String education) {
    this.education = education;
}

public String getSkills() {
    return skills;
}

public void setSkills(String skills) {
    this.skills = skills;
}

public String getInterests() {
    return interests;
}

public void setInterests(String interests) {
    this.interests = interests;
}

public String getTargetRole() {
    return targetRole;
}

public void setTargetRole(String targetRole) {
    this.targetRole = targetRole;
}
public Boolean getEmailVerified() {
    return emailVerified;
}

public void setEmailVerified(Boolean emailVerified) {
    this.emailVerified = emailVerified;
}

public String getOtpCode() {
    return otpCode;
}

public void setOtpCode(String otpCode) {
    this.otpCode = otpCode;
}

public LocalDateTime getOtpExpiresAt() {
    return otpExpiresAt;
}

public void setOtpExpiresAt(LocalDateTime otpExpiresAt) {
    this.otpExpiresAt = otpExpiresAt;
}
}
