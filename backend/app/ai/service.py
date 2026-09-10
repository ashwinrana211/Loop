from datetime import datetime, timezone
import re

from sqlalchemy.orm import Session
from fastapi import HTTPException

from app.ai.context import ConversationContext, UserSubjectOverview, build_conversation_context
from app.ai.prompt import build_provider_messages
from app.ai.providers import get_provider
from app.ai.suggestion import extract_context_suggestion, extract_subject_chat_suggestion
from app.models.conversation import Conversation
from app.models.enums import MessageRole
from app.models.message import Message
from app.ai.providers.base import AIRetryableProviderError


def _explicit_subject_match(context: ConversationContext) -> UserSubjectOverview | None:
    """Resolve an explicit subject/topic mention to exactly one subject.

    This makes the switch action dependable for literal mentions without
    guessing from broad learning language. Ambiguous matches produce no
    recommendation and leave the model marker as the only other signal.
    """
    latest_user_message = next(
        (message.content for message in reversed(context.recent_messages)
         if message.role == MessageRole.USER),
        None,
    )
    if not latest_user_message:
        return None

    matched_subject_ids: set[int] = set()
    for subject in context.user_subjects:
        candidate_names = [subject.name, *(topic.name for topic in subject.topics)]
        for name in candidate_names:
            # Treat punctuation as a valid boundary while avoiding partial
            # matches such as "art" inside "earth".
            escaped_name = re.escape(name.strip()).replace(r"\ ", r"\s+")
            pattern = rf"(?<!\w){escaped_name}(?!\w)"
            if name.strip() and re.search(pattern, latest_user_message, re.IGNORECASE):
                matched_subject_ids.add(subject.id)
                break

    if len(matched_subject_ids) != 1:
        return None
    subject_id = next(iter(matched_subject_ids))
    return next(subject for subject in context.user_subjects if subject.id == subject_id)


def reply_to_saved_message(db: Session, user_id: int, conversation_id: int, user_message_id: int) -> Message:
    # Keep the conversation locked through generation and commit. Concurrent
    # retries wait, then return the already saved reply without another AI call.
    conversation = db.query(Conversation).filter_by(id=conversation_id, user_id=user_id).with_for_update().first()
    if conversation is None:
        raise HTTPException(404, "Conversation not found")
    recent = db.query(Message).filter_by(conversation_id=conversation_id).order_by(Message.id.desc()).limit(2).all()
    if recent and recent[0].role == MessageRole.ASSISTANT:
        if len(recent) == 2 and recent[1].id == user_message_id:
            return recent[0]
    elif recent and recent[0].id == user_message_id:
        return generate_assistant_reply(db, conversation)
    raise HTTPException(409, "This conversation has changed. Reload it before trying again.")


def generate_assistant_reply(db: Session, conversation: Conversation) -> Message:
    """
    Builds fresh context, calls the configured AI provider, and persists the
    reply. The caller (the router) must have already persisted the user's
    message and committed it *before* calling this - that way, if the
    provider call raises, the user's message is already safely saved and
    nothing fake gets written for the assistant side.
    """
    context = build_conversation_context(db, conversation)
    system_instruction, messages = build_provider_messages(context)

    provider = get_provider()
    response = provider.complete(messages, system_instruction)

    # Never persisted or re-sent to the model - if present, it's attached
    # below as a transient attribute purely for this one HTTP response, so
    # the user can act on it before it's ever written anywhere.
    content, suggestion = extract_context_suggestion(response.content)
    content, subject_chat_suggestion = extract_subject_chat_suggestion(content)
    if not content.strip():
        raise AIRetryableProviderError("The provider returned no visible reply")
    if conversation.subject_id is None:
        # Nothing to attach a suggestion to in a general conversation - a
        # stray marker here would only ever be a model mistake, not
        # something the frontend has any subject to save it against.
        suggestion = None
        suggested_subject = next(
            (subject for subject in context.user_subjects
             if subject_chat_suggestion and subject.id == subject_chat_suggestion.subject_id),
            None,
        )
        if suggested_subject is None:
            suggested_subject = _explicit_subject_match(context)
    else:
        # Scope-switch suggestions are only meaningful in general chat. A
        # provider marker in a subject/topic chat is stripped and ignored.
        suggested_subject = None

    assistant_message = Message(
        conversation_id=conversation.id,
        role=MessageRole.ASSISTANT,
        content=content,
    )
    db.add(assistant_message)
    conversation.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(assistant_message)
    assistant_message.suggested_context_update = suggestion
    assistant_message.suggested_subject_chat = (
        {"subject_id": suggested_subject.id, "subject_name": suggested_subject.name}
        if suggested_subject else None
    )
    return assistant_message
