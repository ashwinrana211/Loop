from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.models.enums import ProgressStatus


class AssignmentCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None
    requirements: Optional[str] = None
    topic_id: Optional[int] = None
    due_date: Optional[datetime] = None
    status: ProgressStatus = ProgressStatus.NOT_STARTED


class AssignmentUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    requirements: Optional[str] = None
    topic_id: Optional[int] = None
    due_date: Optional[datetime] = None
    status: Optional[ProgressStatus] = None


class AssignmentRead(BaseModel):
    id: int
    subject_id: int
    topic_id: Optional[int]
    title: str
    description: Optional[str]
    requirements: Optional[str]
    status: ProgressStatus
    due_date: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
