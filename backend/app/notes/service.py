from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.note import Note
from app.models.subject import Subject
from app.models.topic import Topic

NOTE_NOT_FOUND = HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Note not found")


def get_owned_note(db: Session, subject: Subject, user_id: int, note_id: int) -> Note:
    note = (
        db.query(Note)
        .filter(Note.id == note_id, Note.subject_id == subject.id, Note.user_id == user_id)
        .first()
    )
    if note is None:
        raise NOTE_NOT_FOUND
    return note


def validate_topic_in_subject(db: Session, subject: Subject, topic_id: int) -> Topic:
    topic = db.query(Topic).filter(Topic.id == topic_id, Topic.subject_id == subject.id).first()
    if topic is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="topic_id must reference a topic within the same subject",
        )
    return topic
