from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.dashboard.schemas import DashboardResponse
from app.dashboard.service import (
    get_continue_learning,
    get_overview,
    get_learning_start,
    get_subject_summaries,
    get_upcoming_assignments,
)
from app.db.session import get_db
from app.models.user import User
from app.progress.service import get_recent_activity, get_weak_topics

router = APIRouter(tags=["dashboard"])


@router.get("/dashboard", response_model=DashboardResponse)
def read_dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    return {
        "learning_start": get_learning_start(db, current_user.id),
        "overview": get_overview(db, current_user.id),
        "continue_learning": get_continue_learning(db, current_user.id),
        "recent_activity": get_recent_activity(db, current_user.id, limit=5),
        "weak_topics": get_weak_topics(db, current_user.id, limit=5),
        "upcoming_assignments": get_upcoming_assignments(db, current_user.id, limit=5),
        "subjects": get_subject_summaries(db, current_user.id),
    }
