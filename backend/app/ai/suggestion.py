"""
Parses an optional "save this to subject context?" marker out of an
assistant reply. This is the only mechanism by which the assistant can
propose a SubjectContext change - it never writes to the database itself.
The marker is stripped from the stored/displayed message either way, so it
never leaks into conversation history or a future prompt.
"""

import re

from pydantic import BaseModel

VALID_FIELDS = {"teaching_style", "teacher_preferences", "assignment_guidelines", "additional_context"}

# Matches a single trailing marker line, e.g.:
# [[SAVE_CONTEXT: field=teaching_style | value=Socratic - asks guiding questions]]
_SUGGESTION_PATTERN = re.compile(
    r"\n?\[\[SAVE_CONTEXT:\s*field=(?P<field>\w+)\s*\|\s*value=(?P<value>.+?)\]\]\s*$",
    re.DOTALL,
)


class ContextSuggestion(BaseModel):
    field: str
    value: str


class SubjectChatSuggestion(BaseModel):
    subject_id: int


_SUBJECT_CHAT_PATTERN = re.compile(
    r"\n?\[\[OPEN_SUBJECT_CHAT:\s*subject_id=(?P<subject_id>\d+)\]\]\s*$"
)


def extract_subject_chat_suggestion(content: str) -> tuple[str, SubjectChatSuggestion | None]:
    """Remove a trailing general-chat scope marker and return its subject ID.

    Ownership and membership in the supplied context are validated by the
    service layer before this can reach a client.
    """
    match = _SUBJECT_CHAT_PATTERN.search(content)
    if not match:
        return content, None
    cleaned = content[: match.start()].rstrip()
    return cleaned, SubjectChatSuggestion(subject_id=int(match.group("subject_id")))


def extract_context_suggestion(content: str) -> tuple[str, ContextSuggestion | None]:
    """Returns (content with the marker removed, suggestion or None). A
    marker naming an unrecognized field is treated as noise and stripped
    without producing a suggestion, rather than surfacing something the
    frontend/backend don't know how to save."""
    match = _SUGGESTION_PATTERN.search(content)
    if not match:
        return content, None

    cleaned = content[: match.start()].rstrip()
    field = match.group("field")
    value = match.group("value").strip()

    if field not in VALID_FIELDS or not value:
        return cleaned, None

    return cleaned, ContextSuggestion(field=field, value=value)
