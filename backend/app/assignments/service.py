from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.assignment import Assignment
from app.models.subject import Subject

ASSIGNMENT_NOT_FOUND = HTTPException(
    status_code=status.HTTP_404_NOT_FOUND, detail="Assignment not found"
)


def get_owned_assignment(
    db: Session, subject: Subject, user_id: int, assignment_id: int
) -> Assignment:
    assignment = (
        db.query(Assignment)
        .filter(
            Assignment.id == assignment_id,
            Assignment.subject_id == subject.id,
            Assignment.user_id == user_id,
        )
        .first()
    )
    if assignment is None:
        raise ASSIGNMENT_NOT_FOUND
    return assignment
