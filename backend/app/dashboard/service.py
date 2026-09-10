from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.models.assignment import Assignment
from app.models.enums import ProgressStatus
from app.models.study_session import StudySession
from app.models.subject import Subject
from app.models.topic import Topic
from app.models.conversation import Conversation
from app.progress.service import derive_subject_learning_state, get_study_streak


def get_learning_start(db: Session, user_id: int) -> Optional[dict]:
    """Offer a conversation or first unfinished topic before a study session exists."""
    conversation = (
        db.query(Conversation).join(Topic, Conversation.topic_id == Topic.id)
        .join(Subject, Topic.subject_id == Subject.id)
        .filter(Conversation.user_id == user_id, Subject.user_id == user_id,
                Topic.status != ProgressStatus.COMPLETED)
        .order_by(Conversation.updated_at.desc(), Conversation.id.desc()).first()
    )
    topic = conversation.topic if conversation else (
        db.query(Topic).join(Subject).filter(Subject.user_id == user_id,
                                           Topic.status != ProgressStatus.COMPLETED)
        .order_by(Subject.created_at.asc(), Topic.created_at.asc(), Topic.id.asc()).first()
    )
    if topic is None:
        return None
    return {"subject_id": topic.subject_id, "subject_name": topic.subject.name,
            "topic_id": topic.id, "topic_name": topic.name,
            "conversation_id": conversation.id if conversation else None}


def get_overview(db: Session, user_id: int) -> dict:
    session_stats = (
        db.query(
            func.count(StudySession.id),
            func.coalesce(func.sum(StudySession.duration_minutes), 0),
            func.count(func.distinct(StudySession.subject_id)),
        )
        .filter(StudySession.user_id == user_id)
        .one()
    )
    total_sessions, total_minutes, active_subjects = session_stats

    total_subjects = db.query(func.count(Subject.id)).filter(Subject.user_id == user_id).scalar()

    return {
        "total_study_sessions": total_sessions,
        "total_completed_study_minutes": int(total_minutes),
        "current_streak_days": get_study_streak(db, user_id),
        "total_subjects": total_subjects,
        "active_subjects": active_subjects,
    }


def get_continue_learning(db: Session, user_id: int) -> Optional[dict]:
    session = (
        db.query(StudySession)
        .options(joinedload(StudySession.subject), joinedload(StudySession.topic))
        .filter(StudySession.user_id == user_id, StudySession.topic_id.isnot(None))
        .order_by(StudySession.started_at.desc())
        .first()
    )
    if session is None:
        return None

    return {
        "subject_id": session.subject_id,
        "subject_name": session.subject.name,
        "topic_id": session.topic_id,
        "topic_name": session.topic.name,
        "activity_type": session.activity_type,
        "started_at": session.started_at,
        "ended_at": session.ended_at,
        "duration_minutes": session.duration_minutes,
    }


def get_upcoming_assignments(db: Session, user_id: int, limit: int = 5) -> list[dict]:
    now = datetime.now(timezone.utc)
    assignments = (
        db.query(Assignment)
        .options(joinedload(Assignment.subject), joinedload(Assignment.topic))
        .filter(
            Assignment.user_id == user_id,
            Assignment.due_date.isnot(None),
            Assignment.due_date > now,
            Assignment.status != ProgressStatus.COMPLETED,
        )
        .order_by(Assignment.due_date.asc())
        .limit(limit)
        .all()
    )

    return [
        {
            "assignment_id": assignment.id,
            "subject_id": assignment.subject_id,
            "subject_name": assignment.subject.name,
            "topic_id": assignment.topic_id,
            "topic_name": assignment.topic.name if assignment.topic else None,
            "title": assignment.title,
            "description": assignment.description,
            "status": assignment.status,
            "due_date": assignment.due_date,
        }
        for assignment in assignments
    ]


def get_subject_summaries(db: Session, user_id: int) -> list[dict]:
    subjects = db.query(Subject).filter(Subject.user_id == user_id).all()

    topic_rows = (
        db.query(Topic.subject_id, Topic.status, func.count(Topic.id))
        .join(Subject, Subject.id == Topic.subject_id)
        .filter(Subject.user_id == user_id)
        .group_by(Topic.subject_id, Topic.status)
        .all()
    )
    topic_counts: dict[int, dict[ProgressStatus, int]] = {}
    for subject_id, topic_status, count in topic_rows:
        topic_counts.setdefault(subject_id, {})[topic_status] = count

    session_rows = (
        db.query(
            StudySession.subject_id,
            func.count(StudySession.id),
            func.coalesce(func.sum(StudySession.duration_minutes), 0),
            func.max(StudySession.started_at),
        )
        .filter(StudySession.user_id == user_id)
        .group_by(StudySession.subject_id)
        .all()
    )
    session_stats = {
        subject_id: (session_count, total_minutes, last_studied_at)
        for subject_id, session_count, total_minutes, last_studied_at in session_rows
    }

    summaries = []
    for subject in subjects:
        statuses = topic_counts.get(subject.id, {})
        not_started_topic_count = statuses.get(ProgressStatus.NOT_STARTED, 0)
        in_progress_topic_count = statuses.get(ProgressStatus.IN_PROGRESS, 0)
        completed_topic_count = statuses.get(ProgressStatus.COMPLETED, 0)
        topic_count = sum(statuses.values())
        completion_percentage = (
            round((completed_topic_count / topic_count) * 100, 2) if topic_count else 0.0
        )

        session_count, total_minutes, last_studied_at = session_stats.get(subject.id, (0, 0, None))

        summaries.append(
            {
                "subject_id": subject.id,
                "subject_name": subject.name,
                "topic_count": topic_count,
                "completed_topic_count": completed_topic_count,
                "completion_percentage": completion_percentage,
                "learning_state": derive_subject_learning_state(
                    not_started_topic_count, in_progress_topic_count, completed_topic_count, topic_count
                ),
                "total_study_minutes": int(total_minutes),
                "study_session_count": session_count,
                "last_studied_at": last_studied_at,
            }
        )

    # Most recently studied first; subjects never studied (last_studied_at is
    # None) sort after all studied subjects.
    summaries.sort(
        key=lambda s: (0, -s["last_studied_at"].timestamp()) if s["last_studied_at"] else (1, 0)
    )
    return summaries
