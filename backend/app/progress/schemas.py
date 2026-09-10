from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.models.enums import ActivityType, ProgressStatus


class SubjectProgress(BaseModel):
    total_topics: int
    not_started_topics: int
    in_progress_topics: int
    completed_topics: int
    completion_percentage: float
    learning_state: ProgressStatus

    total_study_sessions: int
    total_study_minutes: int
    average_understanding_rating: Optional[float]
    average_difficulty_rating: Optional[float]

    total_assignments: int
    not_started_assignments: int
    in_progress_assignments: int
    completed_assignments: int


class TopicProgress(BaseModel):
    topic_id: int
    topic_name: str
    status: ProgressStatus
    direct_study_session_count: int
    direct_study_minutes: int
    average_understanding_rating: Optional[float]
    average_difficulty_rating: Optional[float]
    note_count: int
    assignment_count: int


class RecentActivityItem(BaseModel):
    session_id: int
    topic_id: Optional[int]
    topic_name: Optional[str]
    activity_type: ActivityType
    started_at: datetime
    ended_at: Optional[datetime]
    duration_minutes: Optional[int]
    understanding_rating: Optional[int]
    difficulty_rating: Optional[int]
    notes: Optional[str]


class WeakTopic(BaseModel):
    topic_id: int
    topic_name: str
    average_understanding_rating: Optional[float]
    average_difficulty_rating: Optional[float]
    completed_session_count: int
    total_study_minutes: int


class StudyStreak(BaseModel):
    current_streak_days: int
