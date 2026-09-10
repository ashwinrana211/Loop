from typing import Optional

from sqlalchemy import ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import TimestampMixin
from app.db.session import Base


class SubjectContext(Base, TimestampMixin):
    """Freeform, extensible personalization context for a subject.

    New context fields can be added as nullable columns later without
    restructuring existing data.
    """

    __tablename__ = "subject_contexts"

    id: Mapped[int] = mapped_column(primary_key=True)
    subject_id: Mapped[int] = mapped_column(
        ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False, unique=True, index=True
    )
    teaching_style: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    teacher_preferences: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    assignment_guidelines: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    additional_context: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    subject: Mapped["Subject"] = relationship(back_populates="context")
