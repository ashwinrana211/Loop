from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator

from app.models.enums import MessageRole


class ConversationCreate(BaseModel):
    subject_id: Optional[int] = None
    topic_id: Optional[int] = None


class ConversationRead(BaseModel):
    id: int
    subject_id: Optional[int]
    topic_id: Optional[int]
    title: Optional[str]
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class UserMessageCreate(BaseModel):
    """Only ever creates a role=user message - the client has no way to
    specify a role at all, so it can never impersonate the assistant."""

    content: str = Field(min_length=1)

    @field_validator("content")
    @classmethod
    def not_blank(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("content cannot be empty")
        return trimmed


class ReplyRequest(BaseModel):
    user_message_id: int = Field(gt=0)


class ContextSuggestionRead(BaseModel):
    field: str
    value: str


class SubjectChatSuggestionRead(BaseModel):
    subject_id: int
    subject_name: str


class MessageRead(BaseModel):
    id: int
    conversation_id: int
    role: MessageRole
    content: str
    created_at: datetime
    # Only ever set on the direct response to sending a message - never
    # persisted, so it won't reappear on a later GET of message history.
    suggested_context_update: Optional[ContextSuggestionRead] = None
    # Transient, validated against the authenticated user's general-chat
    # context, and only present on the direct provider response.
    suggested_subject_chat: Optional[SubjectChatSuggestionRead] = None

    model_config = {"from_attributes": True}
