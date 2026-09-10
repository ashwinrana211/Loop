from datetime import datetime
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.study_session import StudySession
from app.models.subject import Subject

SESSION_NOT_FOUND = HTTPException(
    status_code=status.HTTP_404_NOT_FOUND, detail="Study session not found"
)


def get_owned_session(
    db: Session, subject: Subject, user_id: int, session_id: int
) -> StudySession:
    session = (
        db.query(StudySession)
        .filter(
            StudySession.id == session_id,
            StudySession.subject_id == subject.id,
            StudySession.user_id == user_id,
        )
        .first()
    )
    if session is None:
        raise SESSION_NOT_FOUND
    return session


def compute_duration_minutes(
    started_at: datetime, ended_at: Optional[datetime]
) -> Optional[int]:
    if ended_at is None:
        return None

    if ended_at < started_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="ended_at must be after started_at",
        )

    delta = ended_at - started_at
    return int(delta.total_seconds() // 60)
