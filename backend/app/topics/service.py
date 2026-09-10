from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.subject import Subject
from app.models.topic import Topic

TOPIC_NOT_FOUND = HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found")


def get_owned_topic(db: Session, subject: Subject, topic_id: int) -> Topic:
    topic = (
        db.query(Topic)
        .filter(Topic.id == topic_id, Topic.subject_id == subject.id)
        .first()
    )
    if topic is None:
        raise TOPIC_NOT_FOUND
    return topic


def validate_parent_topic(
    db: Session, subject: Subject, parent_topic_id: int, current_topic_id: int | None = None
) -> Topic:
    if parent_topic_id == current_topic_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A topic cannot be its own parent",
        )

    parent = (
        db.query(Topic)
        .filter(Topic.id == parent_topic_id, Topic.subject_id == subject.id)
        .first()
    )
    if parent is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="parent_topic_id must reference a topic within the same subject",
        )

    if current_topic_id is not None:
        ancestor = parent
        while ancestor is not None:
            if ancestor.id == current_topic_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="parent_topic_id cannot be a descendant of the topic",
                )
            ancestor = ancestor.parent_topic

    return parent
