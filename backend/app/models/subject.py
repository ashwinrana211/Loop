from typing import List, Optional

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import TimestampMixin
from app.db.session import Base


class Subject(Base, TimestampMixin):
    __tablename__ = "subjects"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    user: Mapped["User"] = relationship(back_populates="subjects")
    context: Mapped[Optional["SubjectContext"]] = relationship(
        back_populates="subject", cascade="all, delete-orphan", uselist=False, passive_deletes=True
    )
    topics: Mapped[List["Topic"]] = relationship(
        back_populates="subject", cascade="all, delete-orphan", passive_deletes=True
    )
    notes: Mapped[List["Note"]] = relationship(
        back_populates="subject", cascade="all, delete-orphan", passive_deletes=True
    )
    assignments: Mapped[List["Assignment"]] = relationship(
        back_populates="subject", cascade="all, delete-orphan", passive_deletes=True
    )
    study_sessions: Mapped[List["StudySession"]] = relationship(
        back_populates="subject", cascade="all, delete-orphan", passive_deletes=True
    )
    conversations: Mapped[List["Conversation"]] = relationship(
        back_populates="subject", cascade="all, delete-orphan", passive_deletes=True
    )
