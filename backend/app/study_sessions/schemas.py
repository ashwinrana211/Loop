from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.models.enums import ActivityType


class StudySessionCreate(BaseModel):
    topic_id: Optional[int] = None
    activity_type: ActivityType
    started_at: datetime
    ended_at: Optional[datetime] = None
    understanding_rating: Optional[int] = Field(default=None, ge=1, le=5)
    difficulty_rating: Optional[int] = Field(default=None, ge=1, le=5)
    notes: Optional[str] = None


class StudySessionUpdate(BaseModel):
    topic_id: Optional[int] = None
    activity_type: Optional[ActivityType] = None
    ended_at: Optional[datetime] = None
    understanding_rating: Optional[int] = Field(default=None, ge=1, le=5)
    difficulty_rating: Optional[int] = Field(default=None, ge=1, le=5)
    notes: Optional[str] = None


class StudySessionRead(BaseModel):
    id: int
    subject_id: int
    topic_id: Optional[int]
    activity_type: ActivityType
    started_at: datetime
    ended_at: Optional[datetime]
    duration_minutes: Optional[int]
    understanding_rating: Optional[int]
    difficulty_rating: Optional[int]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
