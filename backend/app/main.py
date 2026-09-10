from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.health import router as health_router
from app.core.config import settings
from app.auth.router import router as auth_router
from app.subjects.router import router as subjects_router
from app.topics.router import router as topics_router
from app.notes.router import router as notes_router
from app.assignments.router import router as assignments_router
from app.study_sessions.router import router as study_sessions_router
from app.progress.router import router as progress_router
from app.dashboard.router import router as dashboard_router
from app.ai.router import router as ai_router
from app.learning_setup.router import router as learning_setup_router

app = FastAPI(title="AI Learning Assistant API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(auth_router)
app.include_router(subjects_router)
app.include_router(topics_router)
app.include_router(notes_router)
app.include_router(assignments_router)
app.include_router(study_sessions_router)
app.include_router(progress_router)
app.include_router(dashboard_router)
app.include_router(ai_router)
app.include_router(learning_setup_router)
