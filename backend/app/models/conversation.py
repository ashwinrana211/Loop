from typing import List, Optional

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import TimestampMixin
from app.db.session import Base


class Conversation(Base, TimestampMixin):
    """A persisted AI chat thread. Purely for continuity/persistence - the
    AI's actual awareness of the user's learning comes from the existing
    structured data (subjects, topics, progress, etc.), not from anything
    stored here.
    """

    __tablename__ = "conversations"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    subject_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("subjects.id", ondelete="CASCADE"), nullable=True, index=True
    )
    topic_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("topics.id", ondelete="SET NULL"), nullable=True, index=True
    )
    # Set once, from the first user message (see app/ai/router.py) - never
    # recomputed after that, so editing/deleting later messages doesn't
    # retroactively change how a conversation is labeled in history.
    title: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)

    user: Mapped["User"] = relationship(back_populates="conversations")
    subject: Mapped[Optional["Subject"]] = relationship(back_populates="conversations")
    topic: Mapped[Optional["Topic"]] = relationship(back_populates="conversations")
    messages: Mapped[List["Message"]] = relationship(
        back_populates="conversation",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Message.created_at",
    )
