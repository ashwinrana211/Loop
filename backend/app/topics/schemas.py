from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.models.enums import ProgressStatus


class TopicCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None
    parent_topic_id: Optional[int] = None
    status: ProgressStatus = ProgressStatus.NOT_STARTED


class TopicUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    parent_topic_id: Optional[int] = None
    status: Optional[ProgressStatus] = None


class TopicRead(BaseModel):
    id: int
    subject_id: int
    parent_topic_id: Optional[int]
    name: str
    description: Optional[str]
    status: ProgressStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
