# 🚀 AI CareerPilot

**Plan. Prepare. Achieve.**  
An AI-powered full-stack career guidance and placement preparation platform built for students and fresh graduates.

🔗 **Live Demo:** https://ai-career-pilot-one-theta.vercel.app

---

## ✨ Key Features

- **🔐 Secure Authentication & Email OTP Verification**
  - User registration with 6-digit email OTP verification (10-minute expiry) via Brevo Transactional Email API.
  - Forgot Password & OTP-based password reset flow.
  - Stateless JWT authentication, BCrypt password hashing, and user-scoped data isolation.

- **🧭 Personalized AI Career Roadmaps & Auto-Fill Profile**
  - Save Education, Technical Skills, Interests, and Target Job Role once for automatic form fill on future visits.
  - Generate structured, role-specific learning roadmaps using Google Gemini API.
  - Search, sort (Newest/Oldest), view, delete, and export roadmaps as PDF.

- **📄 AI Resume Analyzer (ATS Review)**
  - Upload PDF resumes; extracts text server-side using Apache PDFBox.
  - Generates ATS score (out of 100), strengths, missing ATS keywords, concrete bullet-point rewrites, and actionable next steps.
  - Persists user-specific analysis history in PostgreSQL with PDF export.

- **🎥 Live Split-Screen Voice AI Mock Interviewer**
  - Real-time conversational AI interviewer that reacts to candidate answers with dynamic follow-up questions.
  - Browser Speech-to-Text microphone input, Text-to-Speech question playback, optional webcam preview, live session timer, and filler-word tracking (`um`, `uh`, `like`, `basically`).
  - Generates a detailed post-interview scorecard with ideal answers and saves sessions to PostgreSQL.

- **💼 Region-Wise Live Job Recommendations & Application Tracker**
  - Fetches live openings across India, USA, UK, Canada, Germany, Australia, Singapore (Adzuna API with 15-minute server-side caching) plus global remote openings.
  - Automatically highlights jobs matching the user's saved Career Profile (`Recommended`).
  - Full Job Description modal, bookmarking, and PostgreSQL application status tracking (`Saved` → `Applied` → `Interviewing` → `Offer` → `Rejected`).

- **📊 Dynamic Progress Dashboard**
  - Live progress ring and activity counters computed directly from PostgreSQL records across all modules.

---

## 🛠 Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React, JavaScript, Vite, React Router, React Markdown, Custom CSS |
| **Backend** | Java 17, Spring Boot, Spring Security, JWT, BCrypt, Spring Data JPA, Hibernate |
| **Database** | PostgreSQL 18 (Local + Neon Serverless Cloud) |
| **External APIs & Libraries** | Google Gemini API, Apache PDFBox 3, Brevo Email API, Adzuna Jobs API |
| **Deployment** | Docker + Render (Backend), Vercel (Frontend), Neon (PostgreSQL) |

---

## 📡 Core REST API Endpoints

### Authentication & Profile
- `POST /api/auth/register` — Register user & send 6-digit verification OTP
- `POST /api/auth/verify-otp` — Verify email OTP
- `POST /api/auth/login` — Authenticate & receive JWT token
- `POST /api/auth/forgot-password` — Send password reset OTP
- `POST /api/auth/reset-password` — Verify OTP & update password
- `GET / PUT /api/auth/me` — Fetch / update user account
- `GET / PUT /api/auth/career-profile` — Fetch / save Career Profile

### Career Guidance
- `POST /api/career/roadmap` — Generate & save AI career roadmap
- `GET /api/career/history` — Fetch user's saved roadmaps
- `DELETE /api/career/history/{id}` — Delete a saved roadmap

### AI Resume Analyzer
- `POST /api/resume/analyze` — Upload PDF resume, extract text & generate ATS review
- `GET /api/resume/history` — Fetch user's saved resume analyses
- `DELETE /api/resume/history/{id}` — Delete a saved analysis

### Live Mock Interview
- `POST /api/interview/next` — Generate next conversational follow-up question
- `POST /api/interview/evaluate` — Evaluate full interview transcript & save scorecard
- `GET /api/interview/history` — Fetch saved mock interview scorecards
- `DELETE /api/interview/history/{id}` — Delete a saved interview

### Jobs & Application Tracker
- `GET /api/jobs` — Fetch region/city-filtered live jobs with profile matching
- `GET /api/jobs/saved` — Fetch user's bookmarked jobs
- `POST /api/jobs/save` — Save/bookmark a job
- `PUT /api/jobs/saved/{id}/status` — Update application status
- `DELETE /api/jobs/saved/{id}` — Remove saved job

---

## ⚙️ Running Locally

### 1. Backend (`backend/`)
Create a `backend/.env` file (never commit this file):

```env
DB_URL=jdbc:postgresql://localhost:5432/careerpilot
DB_USERNAME=your_db_username
DB_PASSWORD=your_db_password
JWT_SECRET=your_strong_random_secret
GEMINI_API_KEY=your_gemini_api_key
ADZUNA_APP_ID=your_adzuna_app_id
ADZUNA_APP_KEY=your_adzuna_app_key
BREVO_API_KEY=your_brevo_api_key
BREVO_SENDER_EMAIL=your_verified_sender_email
CORS_ALLOWED_ORIGINS=http://localhost:5173