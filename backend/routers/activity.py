from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models, schemas, dependencies

router = APIRouter(tags=["Activity"])


def log_activity(
    db: Session,
    *,
    action: str,
    entity_type: str,
    entity_id: str | int,
    entity_title: str,
    user_email: str,
    details: str | None = None,
) -> models.ActivityLog:
    """Write one row to the activity_log table.

    Call this inside router handlers *after* the db.commit() so the
    entity already exists (for creates/updates) or has been removed
    (for deletes).
    """
    entry = models.ActivityLog(
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        entity_title=entity_title,
        user_email=user_email,
        details=details,
    )
    db.add(entry)
    db.commit()
    return entry


@router.get("", response_model=List[schemas.ActivityLogEntry])
async def list_activity(
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Return recent activity entries, newest first."""
    return (
        db.query(models.ActivityLog)
        .order_by(models.ActivityLog.created_at.desc())
        .limit(limit)
        .all()
    )
