from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field


class SubjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None


class SubjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None


class SubjectRead(BaseModel):
    id: int
    name: str
    description: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class SubjectContextUpsert(BaseModel):
    teaching_style: Optional[str] = None
    teacher_preferences: Optional[str] = None
    assignment_guidelines: Optional[str] = None
    additional_context: Optional[str] = None


class SubjectContextRead(BaseModel):
    id: int
    subject_id: int
    teaching_style: Optional[str]
    teacher_preferences: Optional[str]
    assignment_guidelines: Optional[str]
    additional_context: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
