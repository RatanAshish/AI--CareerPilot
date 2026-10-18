# AI CareerPilot: Project Handoff

Last updated: 2026-10-18

## Goal
AI-powered career and placement platform for 2027 software engineering placements.

## Stack
- Backend: Java 17, Spring Boot 4.1.1, Maven (wrapper), PostgreSQL 18
- Frontend: React + Vite (JavaScript), Node v26
- AI: Google Gemini API, to be called from the backend through an LlmClient interface (not built yet)

## Folder layout
- `backend/`: Spring Boot app (package `com.careerpilot`)
- `frontend/`: React + Vite app
- `docs/`: this handoff file
- `.vscode/launch.json`: run configuration that loads `backend/.env`

## Status
- Phase 0.1 done: Spring Boot project generated, starts on port 8080
- Phase 0.2 done: `GET /api/health` returns status UP
- Phase 0.3 done: database connection, credentials read from environment variables
- Phase 0.4 done: React page at localhost:5173 shows the backend health status through the Vite proxy (`/api` goes to localhost:8080)
- Phase 0.5 in progress: Git, GitHub, README, this file

## How to run
1. Copy `backend/.env.example` to `backend/.env` and fill in the real database username and password. Never commit `.env`.
2. Start the backend: VS Code, Run and Debug, choose BackendApplication, press the green play button.
3. Start the frontend: in a terminal, `cd frontend`, `npm install` (first time only), `npm run dev`.
4. Open http://localhost:5173
5. Stop the backend with the red stop button and the frontend with Control + C.

## Environment variables (names only)
- `DB_USERNAME`
- `DB_PASSWORD`

## Decisions
- Maven, Java 17, Spring Boot 4.1.x
- Package-by-feature backend structure, DTOs (Java records) at API boundaries
- Database `careerpilot` on localhost:5432; credentials only in `backend/.env` (git-ignored), loaded through `launch.json`
- Vite dev proxy instead of CORS configuration for local development
- Planned: Flyway for schema changes, JWT authentication, dedicated database user instead of `postgres`

## Known issues and to-do
- Before the first commit: confirm no real password remains in any tracked file
- The backend connects as the `postgres` superuser; create a dedicated user before Phase 1

## Next step
Finish Phase 0.5, then Phase 1: auth backend (users table, register and login, JWT).