from datetime import datetime
from typing import Optional

from pydantic import BaseModel

from app.models.enums import ActivityType, ProgressStatus


class DashboardOverview(BaseModel):
    total_study_sessions: int
    total_completed_study_minutes: int
    current_streak_days: int
    total_subjects: int
    active_subjects: int


class ContinueLearning(BaseModel):
    subject_id: int
    subject_name: str
    topic_id: int
    topic_name: str
    activity_type: ActivityType
    started_at: datetime
    ended_at: Optional[datetime]
    duration_minutes: Optional[int]


class DashboardActivityItem(BaseModel):
    session_id: int
    subject_id: int
    subject_name: str
    topic_id: Optional[int]
    topic_name: Optional[str]
    activity_type: ActivityType
    started_at: datetime
    ended_at: Optional[datetime]
    duration_minutes: Optional[int]


class DashboardWeakTopic(BaseModel):
    subject_id: int
    subject_name: str
    topic_id: int
    topic_name: str
    average_understanding_rating: Optional[float]
    average_difficulty_rating: Optional[float]
    completed_session_count: int


class UpcomingAssignment(BaseModel):
    assignment_id: int
    subject_id: int
    subject_name: str
    topic_id: Optional[int]
    topic_name: Optional[str]
    title: str
    description: Optional[str]
    status: ProgressStatus
    due_date: datetime


class SubjectSummary(BaseModel):
    subject_id: int
    subject_name: str
    topic_count: int
    completed_topic_count: int
    completion_percentage: float
    learning_state: ProgressStatus
    total_study_minutes: int
    study_session_count: int
    last_studied_at: Optional[datetime]


class LearningStart(BaseModel):
    subject_id: int
    subject_name: str
    topic_id: int
    topic_name: str
    conversation_id: Optional[int] = None


class DashboardResponse(BaseModel):
    learning_start: Optional[LearningStart] = None
    overview: DashboardOverview
    continue_learning: Optional[ContinueLearning]
    recent_activity: list[DashboardActivityItem]
    weak_topics: list[DashboardWeakTopic]
    upcoming_assignments: list[UpcomingAssignment]
    subjects: list[SubjectSummary]
