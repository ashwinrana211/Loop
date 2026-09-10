from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.models.assignment import Assignment
from app.models.enums import ProgressStatus
from app.models.note import Note
from app.models.study_session import StudySession
from app.models.subject import Subject
from app.models.topic import Topic


def _round2(value: Optional[float]) -> Optional[float]:
    return round(value, 2) if value is not None else None


def derive_subject_learning_state(
    not_started: int, in_progress: int, completed: int, total: int
) -> ProgressStatus:
    """
    Derives a subject's overall learning state from its topics' statuses
    (including nested subtopics, since they share the subject via
    Topic.subject_id regardless of nesting depth). This is never persisted -
    always computed fresh from the current topic statuses.

    - No topics, or every topic still not_started -> not_started.
    - Every topic completed -> completed.
    - Anything else (any in_progress, or a not_started/completed mix) -> in_progress,
      since the subject has been worked on but isn't fully done.
    """
    if total == 0 or not_started == total:
        return ProgressStatus.NOT_STARTED
    if completed == total:
        return ProgressStatus.COMPLETED
    return ProgressStatus.IN_PROGRESS


def get_subject_progress(db: Session, subject: Subject, user_id: int) -> dict:
    topic_counts = (
        db.query(Topic.status, func.count(Topic.id))
        .filter(Topic.subject_id == subject.id)
        .group_by(Topic.status)
        .all()
    )
    counts_by_status = {status: count for status, count in topic_counts}
    not_started = counts_by_status.get(ProgressStatus.NOT_STARTED, 0)
    in_progress = counts_by_status.get(ProgressStatus.IN_PROGRESS, 0)
    completed = counts_by_status.get(ProgressStatus.COMPLETED, 0)
    total_topics = not_started + in_progress + completed
    completion_percentage = round((completed / total_topics) * 100, 2) if total_topics else 0.0

    session_stats = (
        db.query(
            func.count(StudySession.id),
            func.coalesce(func.sum(StudySession.duration_minutes), 0),
            func.avg(StudySession.understanding_rating),
            func.avg(StudySession.difficulty_rating),
        )
        .filter(StudySession.subject_id == subject.id, StudySession.user_id == user_id)
        .one()
    )
    total_sessions, total_minutes, avg_understanding, avg_difficulty = session_stats

    assignment_counts = (
        db.query(Assignment.status, func.count(Assignment.id))
        .filter(Assignment.subject_id == subject.id, Assignment.user_id == user_id)
        .group_by(Assignment.status)
        .all()
    )
    counts_by_astatus = {status: count for status, count in assignment_counts}
    a_not_started = counts_by_astatus.get(ProgressStatus.NOT_STARTED, 0)
    a_in_progress = counts_by_astatus.get(ProgressStatus.IN_PROGRESS, 0)
    a_completed = counts_by_astatus.get(ProgressStatus.COMPLETED, 0)
    total_assignments = a_not_started + a_in_progress + a_completed

    return {
        "total_topics": total_topics,
        "not_started_topics": not_started,
        "in_progress_topics": in_progress,
        "completed_topics": completed,
        "completion_percentage": completion_percentage,
        "learning_state": derive_subject_learning_state(not_started, in_progress, completed, total_topics),
        "total_study_sessions": total_sessions,
        "total_study_minutes": int(total_minutes),
        "average_understanding_rating": _round2(avg_understanding),
        "average_difficulty_rating": _round2(avg_difficulty),
        "total_assignments": total_assignments,
        "not_started_assignments": a_not_started,
        "in_progress_assignments": a_in_progress,
        "completed_assignments": a_completed,
    }


def get_topic_progress(db: Session, topic: Topic, user_id: int) -> dict:
    session_stats = (
        db.query(
            func.count(StudySession.id),
            func.coalesce(func.sum(StudySession.duration_minutes), 0),
            func.avg(StudySession.understanding_rating),
            func.avg(StudySession.difficulty_rating),
        )
        .filter(StudySession.topic_id == topic.id, StudySession.user_id == user_id)
        .one()
    )
    session_count, total_minutes, avg_understanding, avg_difficulty = session_stats

    note_count = (
        db.query(func.count(Note.id))
        .filter(Note.topic_id == topic.id, Note.user_id == user_id)
        .scalar()
    )
    assignment_count = (
        db.query(func.count(Assignment.id))
        .filter(Assignment.topic_id == topic.id, Assignment.user_id == user_id)
        .scalar()
    )

    return {
        "topic_id": topic.id,
        "topic_name": topic.name,
        "status": topic.status,
        "direct_study_session_count": session_count,
        "direct_study_minutes": int(total_minutes),
        "average_understanding_rating": _round2(avg_understanding),
        "average_difficulty_rating": _round2(avg_difficulty),
        "note_count": note_count,
        "assignment_count": assignment_count,
    }


def get_recent_activity(
    db: Session,
    user_id: int,
    subject_id: Optional[int] = None,
    topic_id: Optional[int] = None,
    limit: int = 10,
) -> list[dict]:
    query = (
        db.query(StudySession)
        .options(joinedload(StudySession.topic), joinedload(StudySession.subject))
        .filter(StudySession.user_id == user_id)
    )
    if subject_id is not None:
        query = query.filter(StudySession.subject_id == subject_id)
    if topic_id is not None:
        query = query.filter(StudySession.topic_id == topic_id)

    sessions = query.order_by(StudySession.started_at.desc()).limit(limit).all()

    return [
        {
            "session_id": session.id,
            "subject_id": session.subject_id,
            "subject_name": session.subject.name,
            "topic_id": session.topic_id,
            "topic_name": session.topic.name if session.topic else None,
            "activity_type": session.activity_type,
            "started_at": session.started_at,
            "ended_at": session.ended_at,
            "duration_minutes": session.duration_minutes,
            "understanding_rating": session.understanding_rating,
            "difficulty_rating": session.difficulty_rating,
            "notes": session.notes,
        }
        for session in sessions
    ]


def get_weak_topics(
    db: Session,
    user_id: int,
    subject_id: Optional[int] = None,
    limit: Optional[int] = None,
) -> list[dict]:
    query = (
        db.query(
            Topic.id,
            Topic.name,
            Topic.subject_id,
            Subject.name,
            func.avg(StudySession.understanding_rating),
            func.avg(StudySession.difficulty_rating),
            func.count(StudySession.id),
            func.coalesce(func.sum(StudySession.duration_minutes), 0),
        )
        .join(StudySession, StudySession.topic_id == Topic.id)
        .join(Subject, Subject.id == Topic.subject_id)
        .filter(
            StudySession.user_id == user_id,
            StudySession.duration_minutes.isnot(None),
        )
    )
    if subject_id is not None:
        query = query.filter(Topic.subject_id == subject_id)

    rows = (
        query.group_by(Topic.id, Topic.name, Topic.subject_id, Subject.name)
        .having(
            (func.avg(StudySession.understanding_rating) <= 2.5)
            | (func.avg(StudySession.difficulty_rating) >= 4.0)
        )
        .all()
    )

    topics = [
        {
            "topic_id": topic_id,
            "topic_name": topic_name,
            "subject_id": topic_subject_id,
            "subject_name": subject_name,
            "average_understanding_rating": _round2(avg_understanding),
            "average_difficulty_rating": _round2(avg_difficulty),
            "completed_session_count": session_count,
            "total_study_minutes": int(total_minutes),
        }
        for (
            topic_id,
            topic_name,
            topic_subject_id,
            subject_name,
            avg_understanding,
            avg_difficulty,
            session_count,
            total_minutes,
        ) in rows
    ]

    # Deterministic ordering: worst (lowest) understanding first, then worst
    # (highest) difficulty as a tiebreaker. Topics missing a rating are
    # treated as least urgent for that criterion so they still sort
    # predictably without being mistaken for a genuinely low/high rating.
    topics.sort(
        key=lambda t: (
            t["average_understanding_rating"] if t["average_understanding_rating"] is not None else float("inf"),
            -(t["average_difficulty_rating"] if t["average_difficulty_rating"] is not None else float("-inf")),
        )
    )
    if limit is not None:
        topics = topics[:limit]
    return topics


def get_study_streak(db: Session, user_id: int, subject_id: Optional[int] = None) -> int:
    # Study day boundaries are computed in UTC, matching how started_at is
    # stored (timezone-aware, typically UTC). No per-user timezone handling
    # is implemented yet.
    query = db.query(func.date(func.timezone("UTC", StudySession.started_at))).filter(
        StudySession.user_id == user_id
    )
    if subject_id is not None:
        query = query.filter(StudySession.subject_id == subject_id)

    rows = query.distinct().all()
    study_dates = {row[0] for row in rows}
    if not study_dates:
        return 0

    today = datetime.now(timezone.utc).date()
    if today in study_dates:
        cursor = today
    elif (today - timedelta(days=1)) in study_dates:
        cursor = today - timedelta(days=1)
    else:
        return 0

    streak = 0
    while cursor in study_dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak
