from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.session import get_db
from app.models.enums import ActivityType, ProgressStatus
from app.models.study_session import StudySession
from app.models.user import User
from app.notes.service import validate_topic_in_subject
from app.study_sessions.schemas import StudySessionCreate, StudySessionRead, StudySessionUpdate
from app.study_sessions.service import compute_duration_minutes, get_owned_session
from app.subjects.service import get_owned_subject
from app.topics.service import get_owned_topic

router = APIRouter(prefix="/subjects/{subject_id}/study-sessions", tags=["study-sessions"])


@router.post("", response_model=StudySessionRead, status_code=status.HTTP_201_CREATED)
def create_study_session(
    subject_id: int,
    payload: StudySessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StudySession:
    subject = get_owned_subject(db, subject_id, current_user.id)

    if payload.topic_id is not None:
        topic = validate_topic_in_subject(db, subject, payload.topic_id)
        # Starting a session is a real signal of engagement, so move a
        # not-yet-started topic to in_progress. Never auto-completes a
        # topic - that stays an explicit user action.
        if topic.status == ProgressStatus.NOT_STARTED:
            topic.status = ProgressStatus.IN_PROGRESS

    duration_minutes = compute_duration_minutes(payload.started_at, payload.ended_at)

    session = StudySession(
        user_id=current_user.id,
        subject_id=subject.id,
        topic_id=payload.topic_id,
        activity_type=payload.activity_type,
        started_at=payload.started_at,
        ended_at=payload.ended_at,
        duration_minutes=duration_minutes,
        understanding_rating=payload.understanding_rating,
        difficulty_rating=payload.difficulty_rating,
        notes=payload.notes,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.get("", response_model=list[StudySessionRead])
def list_study_sessions(
    subject_id: int,
    topic_id: Optional[int] = Query(default=None),
    activity_type: Optional[ActivityType] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[StudySession]:
    subject = get_owned_subject(db, subject_id, current_user.id)

    query = db.query(StudySession).filter(
        StudySession.subject_id == subject.id, StudySession.user_id == current_user.id
    )

    if topic_id is not None:
        get_owned_topic(db, subject, topic_id)
        query = query.filter(StudySession.topic_id == topic_id)

    if activity_type is not None:
        query = query.filter(StudySession.activity_type == activity_type)

    return query.order_by(StudySession.started_at.desc()).all()


@router.get("/{session_id}", response_model=StudySessionRead)
def get_study_session(
    subject_id: int,
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StudySession:
    subject = get_owned_subject(db, subject_id, current_user.id)
    return get_owned_session(db, subject, current_user.id, session_id)


@router.patch("/{session_id}", response_model=StudySessionRead)
def update_study_session(
    subject_id: int,
    session_id: int,
    payload: StudySessionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StudySession:
    subject = get_owned_subject(db, subject_id, current_user.id)
    session = get_owned_session(db, subject, current_user.id, session_id)

    updates = payload.model_dump(exclude_unset=True)

    if "topic_id" in updates and updates["topic_id"] is not None:
        validate_topic_in_subject(db, subject, updates["topic_id"])

    if "ended_at" in updates:
        # Recalculate duration whenever completion time changes. Explicitly
        # clearing ended_at (set to null) also clears duration_minutes,
        # returning the session to an ongoing state.
        session.duration_minutes = compute_duration_minutes(
            session.started_at, updates["ended_at"]
        )

    for field, value in updates.items():
        setattr(session, field, value)

    db.commit()
    db.refresh(session)
    return session


@router.delete("/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_study_session(
    subject_id: int,
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    subject = get_owned_subject(db, subject_id, current_user.id)
    session = get_owned_session(db, subject, current_user.id, session_id)
    db.delete(session)
    db.commit()
