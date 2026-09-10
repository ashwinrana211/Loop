"""
Conversation/message data access - the only place under app/ai that runs
raw queries against Conversation/Message. Both context.py (assembly) and
service.py (orchestration) depend on this module; it depends on neither of
them, so there is no import cycle regardless of how those two evolve.
"""

from typing import List

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.conversation import Conversation
from app.models.message import Message

CONVERSATION_NOT_FOUND = HTTPException(
    status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found"
)


def get_owned_conversation(db: Session, user_id: int, conversation_id: int) -> Conversation:
    conversation = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == user_id)
        .first()
    )
    if conversation is None:
        raise CONVERSATION_NOT_FOUND
    return conversation


def get_recent_messages(db: Session, conversation_id: int, limit: int) -> List[Message]:
    """
    The most recent `limit` messages, oldest first - the shape context
    assembly needs (recent history, in chronological order), without ever
    loading the full message history to get it.
    """
    recent_desc = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.created_at.desc(), Message.id.desc())
        .limit(limit)
        .all()
    )
    return list(reversed(recent_desc))
