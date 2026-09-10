import logging
import re
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.ai.providers.base import AIProviderError
from app.ai.repository import get_owned_conversation
from app.ai.schemas import ConversationCreate, ConversationRead, MessageRead, UserMessageCreate, ReplyRequest
from app.ai.service import reply_to_saved_message
from app.ai.context import ConversationContext, build_conversation_context
from app.auth.dependencies import get_current_user
from app.db.session import get_db
from app.models.conversation import Conversation
from app.models.enums import MessageRole
from app.models.message import Message
from app.models.user import User
from app.notes.service import validate_topic_in_subject
from app.subjects.service import get_owned_subject

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai/conversations", tags=["ai"])

TITLE_MAX_LENGTH = 60


def _derive_title(content: str) -> str:
    """Mirrors the frontend's truncateText(content, 48)-style preview, but
    computed once here so every client sees the same title without each
    one re-deriving it from message history."""
    flattened = re.sub(r"\s+", " ", content).strip()
    if len(flattened) <= TITLE_MAX_LENGTH:
        return flattened
    return flattened[:TITLE_MAX_LENGTH].rstrip() + "…"


@router.post("", response_model=ConversationRead, status_code=status.HTTP_201_CREATED)
def create_conversation(
    payload: ConversationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Conversation:
    if payload.topic_id is not None and payload.subject_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="subject_id is required when topic_id is provided",
        )

    if payload.subject_id is not None:
        subject = get_owned_subject(db, payload.subject_id, current_user.id)
        if payload.topic_id is not None:
            validate_topic_in_subject(db, subject, payload.topic_id)

    conversation = Conversation(
        user_id=current_user.id,
        subject_id=payload.subject_id,
        topic_id=payload.topic_id,
    )
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


@router.get("", response_model=list[ConversationRead])
def list_conversations(
    subject_id: Optional[int] = Query(default=None),
    topic_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Conversation]:
    if topic_id is not None and subject_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="subject_id is required when filtering by topic_id",
        )

    query = db.query(Conversation).filter(Conversation.user_id == current_user.id)

    if subject_id is not None:
        subject = get_owned_subject(db, subject_id, current_user.id)
        query = query.filter(Conversation.subject_id == subject.id)

        if topic_id is not None:
            validate_topic_in_subject(db, subject, topic_id)
            query = query.filter(Conversation.topic_id == topic_id)

    return query.order_by(Conversation.updated_at.desc()).all()


@router.get("/{conversation_id}", response_model=ConversationRead)
def get_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Conversation:
    return get_owned_conversation(db, current_user.id, conversation_id)


@router.get("/{conversation_id}/messages", response_model=list[MessageRead])
def list_messages(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Message]:
    conversation = get_owned_conversation(db, current_user.id, conversation_id)
    return (
        db.query(Message)
        .filter(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.asc(), Message.id.asc())
        .all()
    )


@router.get("/{conversation_id}/context", response_model=ConversationContext,
            response_model_exclude={"recent_messages"})
def preview_context(conversation_id: int, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_user)):
    conversation = get_owned_conversation(db, current_user.id, conversation_id)
    return build_conversation_context(db, conversation, message_limit=0)


@router.post("/{conversation_id}/reply", response_model=MessageRead)
def retry_reply(conversation_id: int, payload: ReplyRequest, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_user)):
    try:
        return reply_to_saved_message(db, current_user.id, conversation_id, payload.user_message_id)
    except AIProviderError:
        logger.exception("AI reply failed for conversation %s", conversation_id)
        raise HTTPException(503, "Edith couldn't respond. Your message is saved; try the reply again.")


@router.post(
    "/{conversation_id}/messages", response_model=MessageRead, status_code=status.HTTP_201_CREATED
)
def create_user_message(
    conversation_id: int,
    payload: UserMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Message:
    # There is deliberately no way for the client to create an assistant
    # message directly - only the backend ever writes role=assistant, and
    # only after a real provider call below.
    conversation = db.query(Conversation).filter_by(id=conversation_id, user_id=current_user.id).with_for_update().first()
    if conversation is None:
        raise HTTPException(404, "Conversation not found")

    user_message = Message(
        conversation_id=conversation.id,
        role=MessageRole.USER,
        content=payload.content,
    )
    db.add(user_message)
    if conversation.title is None:
        conversation.title = _derive_title(payload.content)
    conversation.updated_at = datetime.now(timezone.utc)
    # Committed before the provider is ever called: if generation fails
    # below, the user's message is already safely persisted and the
    # conversation stays valid - nothing needs to be rolled back.
    db.commit()
    db.refresh(user_message)

    try:
        return reply_to_saved_message(db, current_user.id, conversation.id, user_message.id)
    except AIProviderError:
        logger.exception("AI generation failed for conversation %s", conversation.id)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The AI assistant is temporarily unavailable. Please try again.",
        )


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    conversation = get_owned_conversation(db, current_user.id, conversation_id)
    db.delete(conversation)
    db.commit()
