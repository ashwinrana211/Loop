from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.subject import Subject
from app.models.subject_context import SubjectContext

SUBJECT_NOT_FOUND = HTTPException(
    status_code=status.HTTP_404_NOT_FOUND, detail="Subject not found"
)


def get_owned_subject(db: Session, subject_id: int, user_id: int) -> Subject:
    subject = (
        db.query(Subject)
        .filter(Subject.id == subject_id, Subject.user_id == user_id)
        .first()
    )
    if subject is None:
        raise SUBJECT_NOT_FOUND
    return subject


def get_context_for_subject(db: Session, subject: Subject) -> SubjectContext | None:
    return db.query(SubjectContext).filter(SubjectContext.subject_id == subject.id).first()
