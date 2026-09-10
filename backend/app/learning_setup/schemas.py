from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
Goal = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]


class OutlineRequest(BaseModel):
    goal: Goal
    experience: Literal["unsure", "beginner", "course", "exam"] = "unsure"


class LearningOutline(BaseModel):
    model_config = ConfigDict(extra="forbid")

    subject_name: Name
    topics: list[Name] = Field(min_length=1, max_length=8)
    first_topic_index: int = Field(default=0, ge=0)

    @model_validator(mode="after")
    def validate_topics(self):
        if self.first_topic_index >= len(self.topics):
            raise ValueError("Choose a first topic from the outline")
        if len({topic.casefold() for topic in self.topics}) != len(self.topics):
            raise ValueError("Each topic must have a different name")
        return self


class SetupCreate(OutlineRequest):
    request_id: UUID
    outline: LearningOutline


class SetupRead(BaseModel):
    subject_id: int
    topic_id: int
    conversation_id: int
