from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.auth.dependencies import get_current_user
from app.db.session import get_db
from app.models.topic import Topic
from app.models.user import User
from app.subjects.service import get_owned_subject
from app.topics.schemas import TopicCreate, TopicRead, TopicUpdate
from app.topics.service import get_owned_topic, validate_parent_topic

router = APIRouter(prefix="/subjects/{subject_id}/topics", tags=["topics"])


@router.post("", response_model=TopicRead, status_code=status.HTTP_201_CREATED)
def create_topic(
    subject_id: int,
    payload: TopicCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Topic:
    subject = get_owned_subject(db, subject_id, current_user.id)

    if payload.parent_topic_id is not None:
        validate_parent_topic(db, subject, payload.parent_topic_id)

    topic = Topic(
        subject_id=subject.id,
        parent_topic_id=payload.parent_topic_id,
        name=payload.name,
        description=payload.description,
        status=payload.status,
    )
    db.add(topic)
    db.commit()
    db.refresh(topic)
    return topic


@router.get("", response_model=list[TopicRead])
def list_topics(
    subject_id: int,
    roots_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Topic]:
    subject = get_owned_subject(db, subject_id, current_user.id)

    query = db.query(Topic).filter(Topic.subject_id == subject.id)
    if roots_only:
        query = query.filter(Topic.parent_topic_id.is_(None))

    return query.order_by(Topic.created_at.asc()).all()


@router.get("/{topic_id}", response_model=TopicRead)
def get_topic(
    subject_id: int,
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Topic:
    subject = get_owned_subject(db, subject_id, current_user.id)
    return get_owned_topic(db, subject, topic_id)


@router.patch("/{topic_id}", response_model=TopicRead)
def update_topic(
    subject_id: int,
    topic_id: int,
    payload: TopicUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Topic:
    subject = get_owned_subject(db, subject_id, current_user.id)
    topic = get_owned_topic(db, subject, topic_id)

    updates = payload.model_dump(exclude_unset=True)

    if "parent_topic_id" in updates and updates["parent_topic_id"] is not None:
        validate_parent_topic(db, subject, updates["parent_topic_id"], current_topic_id=topic.id)

    for field, value in updates.items():
        setattr(topic, field, value)

    db.commit()
    db.refresh(topic)
    return topic


@router.delete("/{topic_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_topic(
    subject_id: int,
    topic_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> None:
    subject = get_owned_subject(db, subject_id, current_user.id)
    topic = get_owned_topic(db, subject, topic_id)

    # Child topics cascade-delete at the database level (topics.parent_topic_id
    # is ON DELETE CASCADE); notes/assignments referencing any deleted topic
    # have their topic_id set to NULL (ON DELETE SET NULL), so they remain
    # attached to their subject/user rather than being orphaned or deleted.
    db.delete(topic)
    db.commit()
