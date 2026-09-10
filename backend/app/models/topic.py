from typing import List, Optional

from sqlalchemy import Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import TimestampMixin
from app.db.session import Base
from app.models.enums import ProgressStatus


class Topic(Base, TimestampMixin):
    __tablename__ = "topics"

    id: Mapped[int] = mapped_column(primary_key=True)
    subject_id: Mapped[int] = mapped_column(
        ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, index=True
    )
    parent_topic_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("topics.id", ondelete="CASCADE"), nullable=True, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[ProgressStatus] = mapped_column(
        Enum(ProgressStatus, name="progress_status", native_enum=False, length=20),
        nullable=False,
        default=ProgressStatus.NOT_STARTED,
        server_default=ProgressStatus.NOT_STARTED.value,
    )

    subject: Mapped["Subject"] = relationship(back_populates="topics")
    parent_topic: Mapped[Optional["Topic"]] = relationship(
        back_populates="child_topics", remote_side="Topic.id"
    )
    child_topics: Mapped[List["Topic"]] = relationship(
        back_populates="parent_topic", cascade="all, delete-orphan", passive_deletes=True
    )
    notes: Mapped[List["Note"]] = relationship(back_populates="topic", passive_deletes=True)
    assignments: Mapped[List["Assignment"]] = relationship(
        back_populates="topic", passive_deletes=True
    )
    study_sessions: Mapped[List["StudySession"]] = relationship(
        back_populates="topic", passive_deletes=True
    )
    conversations: Mapped[List["Conversation"]] = relationship(
        back_populates="topic", passive_deletes=True
    )
