from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.session import get_db
from app.models.note import Note
from app.models.user import User
from app.notes.schemas import NoteCreate, NoteRead, NoteUpdate
from app.notes.service import get_owned_note, validate_topic_in_subject
from app.subjects.service import get_owned_subject
from app.topics.service import get_owned_topic

router = APIRouter(prefix="/subjects/{subject_id}/notes", tags=["notes"])


@router.post("", response_model=NoteRead, status_code=status.HTTP_201_CREATED)
def create_note(
    subject_id: int,
    payload: NoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Note:
    subject = get_owned_subject(db, subject_id, current_user.id)

    if payload.topic_id is not None:
        validate_topic_in_subject(db, subject, payload.topic_id)

    note = Note(
        user_id=current_user.id,
        subject_id=subject.id,
        topic_id=payload.topic_id,
        title=payload.title,
        content=payload.content,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@router.get("", response_model=list[NoteRead])
def list_notes(
    subject_id: int,
    topic_id: Optional[int] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Note]:
    subject = get_owned_subject(db, subject_id, current_user.id)

    query = db.query(Note).filter(Note.subject_id == subject.id, Note.user_id == current_user.id)
    if topic_id is not None:
        get_owned_topic(db, subject, topic_id)
        query = query.filter(Note.topic_id == topic_id)

    return query.order_by(Note.updated_at.desc()).all()


@router.get("/{note_id}", response_model=NoteRead)
def get_note(
    subject_id: int,
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Note:
    subject = get_owned_subject(db, subject_id, current_user.id)
    return get_owned_note(db, subject, current_user.id, note_id)


@router.patch("/{note_id}", response_model=NoteRead)
def update_note(
    subject_id: int,
    note_id: int,
    payload: NoteUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Note:
    subject = get_owned_subject(db, subject_id, current_user.id)
    note = get_owned_note(db, subject, current_user.id, note_id)

    updates = payload.model_dump(exclude_unset=True)

    if "topic_id" in updates and updates["topic_id"] is not None:
        validate_topic_in_subject(db, subject, updates["topic_id"])

    for field, value in updates.items():
        setattr(note, field, value)

    db.commit()
    db.refresh(note)
    return note


@router.delete("/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(
    subject_id: int,
    note_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    subject = get_owned_subject(db, subject_id, current_user.id)
    note = get_owned_note(db, subject, current_user.id, note_id)
    db.delete(note)
    db.commit()
