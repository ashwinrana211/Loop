from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.session import get_db
from app.models.subject import Subject
from app.models.subject_context import SubjectContext
from app.models.user import User
from app.subjects.schemas import (
    SubjectContextRead,
    SubjectContextUpsert,
    SubjectCreate,
    SubjectRead,
    SubjectUpdate,
)
from app.subjects.service import get_context_for_subject, get_owned_subject

router = APIRouter(prefix="/subjects", tags=["subjects"])


@router.post("", response_model=SubjectRead, status_code=status.HTTP_201_CREATED)
def create_subject(
    payload: SubjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Subject:
    subject = Subject(
        user_id=current_user.id,
        name=payload.name,
        description=payload.description,
    )
    db.add(subject)
    db.commit()
    db.refresh(subject)
    return subject


@router.get("", response_model=list[SubjectRead])
def list_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Subject]:
    return (
        db.query(Subject)
        .filter(Subject.user_id == current_user.id)
        .order_by(Subject.updated_at.desc())
        .all()
    )


@router.get("/{subject_id}", response_model=SubjectRead)
def get_subject(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Subject:
    return get_owned_subject(db, subject_id, current_user.id)


@router.patch("/{subject_id}", response_model=SubjectRead)
def update_subject(
    subject_id: int,
    payload: SubjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Subject:
    subject = get_owned_subject(db, subject_id, current_user.id)

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(subject, field, value)

    db.commit()
    db.refresh(subject)
    return subject


@router.delete("/{subject_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_subject(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    subject = get_owned_subject(db, subject_id, current_user.id)
    db.delete(subject)
    db.commit()


@router.get("/{subject_id}/context", response_model=SubjectContextRead)
def get_subject_context(
    subject_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SubjectContext:
    subject = get_owned_subject(db, subject_id, current_user.id)
    context = get_context_for_subject(db, subject)
    if context is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Subject context not set"
        )
    return context


@router.put("/{subject_id}/context", response_model=SubjectContextRead)
def upsert_subject_context(
    subject_id: int,
    payload: SubjectContextUpsert,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SubjectContext:
    subject = get_owned_subject(db, subject_id, current_user.id)
    context = get_context_for_subject(db, subject)

    if context is None:
        context = SubjectContext(subject_id=subject.id, **payload.model_dump())
        db.add(context)
    else:
        for field, value in payload.model_dump().items():
            setattr(context, field, value)

    db.commit()
    db.refresh(context)
    return context
