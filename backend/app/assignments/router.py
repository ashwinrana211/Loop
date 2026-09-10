from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.assignments.schemas import AssignmentCreate, AssignmentRead, AssignmentUpdate
from app.assignments.service import get_owned_assignment
from app.auth.dependencies import get_current_user
from app.db.session import get_db
from app.models.assignment import Assignment
from app.models.enums import ProgressStatus
from app.models.user import User
from app.notes.service import validate_topic_in_subject
from app.subjects.service import get_owned_subject
from app.topics.service import get_owned_topic

router = APIRouter(prefix="/subjects/{subject_id}/assignments", tags=["assignments"])


@router.post("", response_model=AssignmentRead, status_code=status.HTTP_201_CREATED)
def create_assignment(
    subject_id: int,
    payload: AssignmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Assignment:
    subject = get_owned_subject(db, subject_id, current_user.id)

    if payload.topic_id is not None:
        validate_topic_in_subject(db, subject, payload.topic_id)

    assignment = Assignment(
        user_id=current_user.id,
        subject_id=subject.id,
        topic_id=payload.topic_id,
        title=payload.title,
        description=payload.description,
        requirements=payload.requirements,
        due_date=payload.due_date,
        status=payload.status,
    )
    db.add(assignment)
    db.commit()
    db.refresh(assignment)
    return assignment


@router.get("", response_model=list[AssignmentRead])
def list_assignments(
    subject_id: int,
    topic_id: Optional[int] = Query(default=None),
    status_filter: Optional[ProgressStatus] = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Assignment]:
    subject = get_owned_subject(db, subject_id, current_user.id)

    query = db.query(Assignment).filter(
        Assignment.subject_id == subject.id, Assignment.user_id == current_user.id
    )

    if topic_id is not None:
        get_owned_topic(db, subject, topic_id)
        query = query.filter(Assignment.topic_id == topic_id)

    if status_filter is not None:
        query = query.filter(Assignment.status == status_filter)

    return query.order_by(
        Assignment.due_date.is_(None), Assignment.due_date.asc(), Assignment.created_at.asc()
    ).all()


@router.get("/{assignment_id}", response_model=AssignmentRead)
def get_assignment(
    subject_id: int,
    assignment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Assignment:
    subject = get_owned_subject(db, subject_id, current_user.id)
    return get_owned_assignment(db, subject, current_user.id, assignment_id)


@router.patch("/{assignment_id}", response_model=AssignmentRead)
def update_assignment(
    subject_id: int,
    assignment_id: int,
    payload: AssignmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Assignment:
    subject = get_owned_subject(db, subject_id, current_user.id)
    assignment = get_owned_assignment(db, subject, current_user.id, assignment_id)

    updates = payload.model_dump(exclude_unset=True)

    if "status" in updates and updates["status"] is None:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="status cannot be null")

    if "topic_id" in updates and updates["topic_id"] is not None:
        validate_topic_in_subject(db, subject, updates["topic_id"])

    for field, value in updates.items():
        setattr(assignment, field, value)

    db.commit()
    db.refresh(assignment)
    return assignment


@router.delete("/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assignment(
    subject_id: int,
    assignment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    subject = get_owned_subject(db, subject_id, current_user.id)
    assignment = get_owned_assignment(db, subject, current_user.id, assignment_id)
    db.delete(assignment)
    db.commit()
