import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.ai.providers.base import AIProviderError
from app.auth.dependencies import get_current_user
from app.db.session import get_db
from app.learning_setup.schemas import LearningOutline, OutlineRequest, SetupCreate, SetupRead
from app.learning_setup.service import create_setup, generate_outline
from app.models.user import User

router = APIRouter(prefix="/learning-setup", tags=["learning setup"])
logger = logging.getLogger(__name__)


@router.post("/outline", response_model=LearningOutline)
def propose_outline(payload: OutlineRequest, current_user: User = Depends(get_current_user)):
    try:
        return generate_outline(payload)
    except AIProviderError:
        logger.exception("Outline generation failed")
        raise HTTPException(503, "Edith couldn't suggest an outline. Try again or create your own.")


@router.post("", response_model=SetupRead)
def confirm_setup(payload: SetupCreate, db: Session = Depends(get_db),
                  current_user: User = Depends(get_current_user)):
    return create_setup(db, current_user.id, payload)
