
package com.careerpilot.career;

import java.time.LocalDateTime;

import com.careerpilot.auth.User;

import jakarta.persistence.*;

@Entity
@Table(name = "career_roadmaps")
public class CareerRoadmap {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String education;

    @Column(nullable = false, length = 2000)
    private String skills;

    @Column(nullable = false, length = 2000)
    private String interests;

    @Column(nullable = false)
    private String targetRole;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String roadmapText;

    private LocalDateTime createdAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    public CareerRoadmap() {
    }

    @PrePersist
    public void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public void setEducation(String education) {
        this.education = education;
    }

    public void setSkills(String skills) {
        this.skills = skills;
    }

    public void setInterests(String interests) {
        this.interests = interests;
    }

    public void setTargetRole(String targetRole) {
        this.targetRole = targetRole;
    }

    public void setRoadmapText(String roadmapText) {
        this.roadmapText = roadmapText;
    }

    public void setUser(User user) {
        this.user = user;
    }
    public Long getId() {
    return id;
}

public String getEducation() {
    return education;
}

public String getSkills() {
    return skills;
}

public String getInterests() {
    return interests;
}

public String getTargetRole() {
    return targetRole;
}

public String getRoadmapText() {
    return roadmapText;
}

public LocalDateTime getCreatedAt() {
    return createdAt;
}
}
