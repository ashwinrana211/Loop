from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.progress.schemas import (
    RecentActivityItem,
    StudyStreak,
    SubjectProgress,
    TopicProgress,
    WeakTopic,
)
from app.progress.service import (
    get_recent_activity,
    get_study_streak,
    get_subject_progress,
    get_topic_progress,
    get_weak_topics,
)
from app.subjects.service import get_owned_subject
from app.topics.service import get_owned_topic

router = APIRouter(prefix="/subjects/{subject_id}", tags=["progress"])


@router.get("/progress", response_model=SubjectProgress)
def read_subject_progress(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    subject = get_owned_subject(db, subject_id, current_user.id)
    return get_subject_progress(db, subject, current_user.id)


@router.get("/topics/{topic_id}/progress", response_model=TopicProgress)
def read_topic_progress(
    subject_id: int,
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    subject = get_owned_subject(db, subject_id, current_user.id)
    topic = get_owned_topic(db, subject, topic_id)
    return get_topic_progress(db, topic, current_user.id)


@router.get("/activity/recent", response_model=list[RecentActivityItem])
def read_recent_activity(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    subject = get_owned_subject(db, subject_id, current_user.id)
    return get_recent_activity(db, current_user.id, subject_id=subject.id)


@router.get("/insights/weak-topics", response_model=list[WeakTopic])
def read_weak_topics(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict]:
    subject = get_owned_subject(db, subject_id, current_user.id)
    return get_weak_topics(db, current_user.id, subject_id=subject.id)


@router.get("/study-streak", response_model=StudyStreak)
def read_study_streak(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    subject = get_owned_subject(db, subject_id, current_user.id)
    streak = get_study_streak(db, current_user.id, subject_id=subject.id)
    return {"current_streak_days": streak}
