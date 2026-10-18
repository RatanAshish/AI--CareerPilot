# AI CareerPilot

AI-powered career and placement platform (work in progress).

## What it will do
- Student registration and login
- Student profile and placement dashboard
- Resume upload with AI analysis
- Job listings with skill-based matching
- AI mock interview practice and performance tracking
- Admin dashboard for jobs and students

## Tech stack
- Backend: Java 17, Spring Boot 4.1.1, Maven, PostgreSQL 18
- Frontend: React + Vite (JavaScript)
- AI: Google Gemini API (planned)

## Current status
Setup phase: a backend health endpoint and a React page that shows its status. See `docs/HANDOFF.md` for details.

## Run locally
Requirements: Java 17, Node.js, PostgreSQL 18 with a database named `careerpilot`.

1. Copy `backend/.env.example` to `backend/.env` and fill in your database username and password.
2. Start the backend from VS Code (Run and Debug, then BackendApplication).
3. In a terminal: `cd frontend`, `npm install`, `npm run dev`.
4. Open http://localhost:5173