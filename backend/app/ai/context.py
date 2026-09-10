"""
Assembles a bounded, provider-independent learning context for a
Conversation, built entirely from the app's existing structured data and
existing services. This is internal infrastructure - no AI provider is
called here. An owner-scoped preview endpoint exposes this data without messages.

Conversation history (recent_messages) exists only for conversational
continuity. Everything else reflects the user's *current* structured
learning state, re-fetched fresh every time - never inferred or persisted
as a separate "memory".
"""

from typing import List, Literal, Optional

from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.ai.repository import get_recent_messages
from app.models.conversation import Conversation
from app.models.enums import MessageRole, ProgressStatus
from app.models.subject import Subject
from app.models.topic import Topic
from app.progress.service import get_recent_activity, get_subject_progress, get_topic_progress, get_weak_topics
from app.subjects.service import get_context_for_subject, get_owned_subject
from app.topics.service import get_owned_topic

DEFAULT_MESSAGE_LIMIT = 15
RECENT_ACTIVITY_LIMIT = 5
WEAK_TOPICS_LIMIT = 3
STRUCTURE_NAME_LIMIT = 10
TOPIC_LIST_LIMIT = 30
USER_SUBJECT_LIMIT = 15
OVERVIEW_TOPIC_LIMIT = 8


ConversationScope = Literal["general", "subject", "topic"]


class SubjectInfo(BaseModel):
    id: int
    name: str
    description: Optional[str]


class SubjectContextInfo(BaseModel):
    teaching_style: Optional[str]
    teacher_preferences: Optional[str]
    assignment_guidelines: Optional[str]
    additional_context: Optional[str]


class SubjectProgressInfo(BaseModel):
    learning_state: ProgressStatus
    completion_percentage: float
    total_topics: int
    completed_topics: int
    in_progress_topics: int
    not_started_topics: int
    total_study_sessions: int
    total_study_minutes: int
    average_understanding_rating: Optional[float]
    average_difficulty_rating: Optional[float]


class SubjectTopicListInfo(BaseModel):
    """Topic names grouped by status, so the assistant can name which
    topics are actually done rather than only knowing aggregate counts.
    Capped at TOPIC_LIST_LIMIT per group - large enough for real use, but
    bounded so a subject with hundreds of topics can't blow up the prompt."""

    completed: List[str]
    in_progress: List[str]
    not_started: List[str]


class TopicInfo(BaseModel):
    """The topic actually in focus. Deliberately not reused for parent/child/
    sibling mentions below - see TopicMention - so this model can grow (more
    fields for the focused topic) without that growth silently leaking into
    every other topic merely *mentioned* for orientation."""

    id: int
    name: str
    description: Optional[str]
    status: ProgressStatus


class TopicMention(BaseModel):
    """A lightweight reference to a topic other than the one in focus (its
    parent, for now). Intentionally minimal and independent of TopicInfo -
    orientation only, never a second copy of the full topic record."""

    name: str
    status: Optional[ProgressStatus] = None


class TopicProgressInfo(BaseModel):
    direct_study_session_count: int
    direct_study_minutes: int
    average_understanding_rating: Optional[float]
    average_difficulty_rating: Optional[float]


class TopicStructureInfo(BaseModel):
    child_names: List[str]
    sibling_names: List[str]


class WeakTopicInfo(BaseModel):
    topic_id: int
    topic_name: str
    average_understanding_rating: Optional[float]
    average_difficulty_rating: Optional[float]


class RecentActivityInfo(BaseModel):
    topic_name: Optional[str]
    duration_minutes: Optional[int]
    understanding_rating: Optional[int]
    difficulty_rating: Optional[int]


class RecentMessageInfo(BaseModel):
    role: MessageRole
    content: str


class UserSubjectOverview(BaseModel):
    """A lightweight, cross-subject orientation for general conversations -
    just enough for the assistant to say what the user is studying without
    guessing. Deliberately shallow: a subject-scoped conversation already
    gets the full SubjectProgressInfo/SubjectTopicListInfo detail above."""

    id: int
    name: str
    completion_percentage: float
    topics: List[TopicMention]


class ConversationContext(BaseModel):
    conversation_id: int
    scope: ConversationScope

    subject: Optional[SubjectInfo] = None
    subject_context: Optional[SubjectContextInfo] = None
    subject_progress: Optional[SubjectProgressInfo] = None
    subject_topics: Optional[SubjectTopicListInfo] = None

    topic: Optional[TopicInfo] = None
    parent_topic: Optional[TopicMention] = None
    topic_structure: Optional[TopicStructureInfo] = None
    topic_progress: Optional[TopicProgressInfo] = None
    topic_weak_signal: Optional[WeakTopicInfo] = None

    weak_topics: List[WeakTopicInfo] = []
    recent_activity: List[RecentActivityInfo] = []
    recent_messages: List[RecentMessageInfo] = []
    user_subjects: List[UserSubjectOverview] = []


def _topic_info(topic: Topic) -> TopicInfo:
    return TopicInfo(id=topic.id, name=topic.name, description=topic.description, status=topic.status)


def _topic_mention(topic: Topic) -> TopicMention:
    return TopicMention(name=topic.name, status=topic.status)


def _weak_topic_info(row: dict) -> WeakTopicInfo:
    return WeakTopicInfo(
        topic_id=row["topic_id"],
        topic_name=row["topic_name"],
        average_understanding_rating=row["average_understanding_rating"],
        average_difficulty_rating=row["average_difficulty_rating"],
    )


def _recent_activity_info(row: dict) -> RecentActivityInfo:
    return RecentActivityInfo(
        topic_name=row["topic_name"],
        duration_minutes=row["duration_minutes"],
        understanding_rating=row["understanding_rating"],
        difficulty_rating=row["difficulty_rating"],
    )


def _subject_topic_list(db: Session, subject_id: int) -> SubjectTopicListInfo:
    rows = db.query(Topic.name, Topic.status).filter(Topic.subject_id == subject_id).all()

    completed = [name for name, status in rows if status == ProgressStatus.COMPLETED]
    in_progress = [name for name, status in rows if status == ProgressStatus.IN_PROGRESS]
    not_started = [name for name, status in rows if status == ProgressStatus.NOT_STARTED]

    return SubjectTopicListInfo(
        completed=completed[:TOPIC_LIST_LIMIT],
        in_progress=in_progress[:TOPIC_LIST_LIMIT],
        not_started=not_started[:TOPIC_LIST_LIMIT],
    )


def _user_subjects_overview(db: Session, user_id: int) -> List[UserSubjectOverview]:
    subjects = (
        db.query(Subject)
        .filter(Subject.user_id == user_id)
        .order_by(Subject.updated_at.desc())
        .limit(USER_SUBJECT_LIMIT)
        .all()
    )

    overview: List[UserSubjectOverview] = []
    for subject in subjects:
        progress = get_subject_progress(db, subject, user_id)
        topics = [
            TopicMention(name=name, status=status)
            for name, status in (
                db.query(Topic.name, Topic.status)
                .filter(Topic.subject_id == subject.id)
                .limit(OVERVIEW_TOPIC_LIMIT)
                .all()
            )
        ]
        overview.append(
            UserSubjectOverview(
                id=subject.id,
                name=subject.name,
                completion_percentage=progress["completion_percentage"],
                topics=topics,
            )
        )
    return overview


def build_conversation_context(
    db: Session, conversation: Conversation, message_limit: int = DEFAULT_MESSAGE_LIMIT
) -> ConversationContext:
    """
    Builds context scoped to the conversation itself - the conversation is
    the only source of scope, never a client-supplied id. Ownership is
    re-validated here (via the same get_owned_subject/get_owned_topic
    helpers used everywhere else) rather than trusting the ORM relationship,
    so a future caller mistake elsewhere can't leak cross-user data through
    this path.
    """
    recent_messages = [
        RecentMessageInfo(role=message.role, content=message.content)
        for message in get_recent_messages(db, conversation.id, message_limit)
    ]

    if conversation.subject_id is None:
        return ConversationContext(
            conversation_id=conversation.id,
            scope="general",
            recent_messages=recent_messages,
            user_subjects=_user_subjects_overview(db, conversation.user_id),
        )

    subject = get_owned_subject(db, conversation.subject_id, conversation.user_id)
    subject_info = SubjectInfo(id=subject.id, name=subject.name, description=subject.description)

    subject_context = get_context_for_subject(db, subject)
    subject_context_info = (
        SubjectContextInfo(
            teaching_style=subject_context.teaching_style,
            teacher_preferences=subject_context.teacher_preferences,
            assignment_guidelines=subject_context.assignment_guidelines,
            additional_context=subject_context.additional_context,
        )
        if subject_context is not None
        else None
    )

    if conversation.topic_id is None:
        progress = get_subject_progress(db, subject, conversation.user_id)
        weak_topics = get_weak_topics(db, conversation.user_id, subject_id=subject.id, limit=WEAK_TOPICS_LIMIT)
        recent_activity = get_recent_activity(
            db, conversation.user_id, subject_id=subject.id, limit=RECENT_ACTIVITY_LIMIT
        )
        subject_topics = _subject_topic_list(db, subject.id)

        return ConversationContext(
            conversation_id=conversation.id,
            scope="subject",
            subject=subject_info,
            subject_context=subject_context_info,
            subject_progress=SubjectProgressInfo(
                learning_state=progress["learning_state"],
                completion_percentage=progress["completion_percentage"],
                total_topics=progress["total_topics"],
                completed_topics=progress["completed_topics"],
                in_progress_topics=progress["in_progress_topics"],
                not_started_topics=progress["not_started_topics"],
                total_study_sessions=progress["total_study_sessions"],
                total_study_minutes=progress["total_study_minutes"],
                average_understanding_rating=progress["average_understanding_rating"],
                average_difficulty_rating=progress["average_difficulty_rating"],
            ),
            subject_topics=subject_topics,
            weak_topics=[_weak_topic_info(row) for row in weak_topics],
            recent_activity=[_recent_activity_info(row) for row in recent_activity],
            recent_messages=recent_messages,
        )

    topic = get_owned_topic(db, subject, conversation.topic_id)

    parent_info = _topic_mention(topic.parent_topic) if topic.parent_topic is not None else None

    child_names = [child.name for child in topic.child_topics[:STRUCTURE_NAME_LIMIT]]
    siblings = (
        db.query(Topic)
        .filter(
            Topic.subject_id == subject.id,
            Topic.parent_topic_id == topic.parent_topic_id,
            Topic.id != topic.id,
        )
        .limit(STRUCTURE_NAME_LIMIT)
        .all()
    )
    sibling_names = [sibling.name for sibling in siblings]

    topic_progress = get_topic_progress(db, topic, conversation.user_id)
    topic_activity = get_recent_activity(
        db, conversation.user_id, subject_id=subject.id, topic_id=topic.id, limit=RECENT_ACTIVITY_LIMIT
    )

    # get_weak_topics is already subject-bounded (a subject's topic count is
    # inherently small); no limit here since we need to check membership for
    # this specific topic, not just take the top few.
    subject_weak_topics = get_weak_topics(db, conversation.user_id, subject_id=subject.id)
    topic_weak_row = next((row for row in subject_weak_topics if row["topic_id"] == topic.id), None)

    return ConversationContext(
        conversation_id=conversation.id,
        scope="topic",
        subject=subject_info,
        subject_context=subject_context_info,
        topic=_topic_info(topic),
        parent_topic=parent_info,
        topic_structure=TopicStructureInfo(child_names=child_names, sibling_names=sibling_names),
        topic_progress=TopicProgressInfo(
            direct_study_session_count=topic_progress["direct_study_session_count"],
            direct_study_minutes=topic_progress["direct_study_minutes"],
            average_understanding_rating=topic_progress["average_understanding_rating"],
            average_difficulty_rating=topic_progress["average_difficulty_rating"],
        ),
        topic_weak_signal=_weak_topic_info(topic_weak_row) if topic_weak_row is not None else None,
        recent_activity=[_recent_activity_info(row) for row in topic_activity],
        recent_messages=recent_messages,
    )
