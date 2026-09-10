from fastapi import APIRouter
from sqlalchemy import text

from app.db.session import engine

router = APIRouter()


@router.get("/health")
def health_check():
    status = {"status": "ok", "database": "unknown"}

    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        status["database"] = "connected"
    except Exception as exc:
        status["status"] = "error"
        status["database"] = f"unreachable: {exc}"

    return status
