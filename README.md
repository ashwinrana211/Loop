# AI Learning Assistant

See [Release 1: first useful learning session](docs/release-1.md) for the guided setup flow, migration, API additions, and verification commands.

Monorepo foundation for an AI-powered learning assistant. Currently provides:

- `frontend/` — Next.js + TypeScript app with a centralized API client, JWT-based auth context, protected/public routing, and an authenticated app shell.
- `backend/` — FastAPI + SQLAlchemy + Pydantic app with a `/health` endpoint.
- PostgreSQL running locally via Docker Compose.
- Core database models (User, Subject, SubjectContext, Topic, Note, Assignment, StudySession) managed with Alembic migrations.
- JWT-based authentication: `POST /auth/register`, `POST /auth/login`, `GET /auth/me`.
- Subject management (owner-scoped): `POST /subjects`, `GET /subjects`, `GET/PATCH/DELETE /subjects/{id}`, `GET/PUT /subjects/{id}/context`.
- Topic/subtopic management (owner-scoped, self-referencing hierarchy): `POST/GET /subjects/{id}/topics`, `GET/PATCH/DELETE /subjects/{id}/topics/{topic_id}`.
- Notes management (owner-scoped, optional topic link): `POST/GET /subjects/{id}/notes`, `GET/PATCH/DELETE /subjects/{id}/notes/{note_id}`.
- Assignment management (owner-scoped, optional topic link, due date/status): `POST/GET /subjects/{id}/assignments`, `GET/PATCH/DELETE /subjects/{id}/assignments/{assignment_id}`.
- Study session tracking (owner-scoped, optional topic link, auto-calculated duration): `POST/GET /subjects/{id}/study-sessions`, `GET/PATCH/DELETE /subjects/{id}/study-sessions/{session_id}`.
- Progress & learning insights (read-only, calculated on the fly, no new tables): `GET /subjects/{id}/progress`, `GET /subjects/{id}/topics/{topic_id}/progress`, `GET /subjects/{id}/activity/recent`, `GET /subjects/{id}/insights/weak-topics`, `GET /subjects/{id}/study-streak`.
- Dashboard aggregation (read-only, cross-subject): `GET /dashboard` — overview, continue-learning, recent activity, weak topics, upcoming assignments, per-subject summaries.

## Prerequisites

- Node.js 18+
- Python 3.11+
- Docker Desktop

## Setup

1. Copy environment files:

   ```
   cp .env.example .env
   cp backend/.env.example backend/.env   # if not already present
   cp frontend/.env.example frontend/.env.local
   ```

2. Start PostgreSQL:

   ```
   docker compose up -d
   ```

3. Start the backend:

   ```
   cd backend
   python -m venv .venv
   .venv\Scripts\activate      # Windows
   pip install -r requirements.txt
   alembic upgrade head
   uvicorn app.main:app --reload
   ```

4. Start the frontend:

   ```
   cd frontend
   npm install
   npm run dev
   ```

## Verify

- Frontend: http://localhost:3000
- Backend health check: http://localhost:8000/health
