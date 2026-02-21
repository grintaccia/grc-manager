from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import cast
from sqlalchemy.dialects.postgresql import JSONB
from typing import List, Optional
from database import get_db
import models, schemas, dependencies
from routers.activity import log_activity

router = APIRouter(tags=["Documents"])

# Valid status transitions — enforces review workflow
# DRAFT -> REVIEW -> APPROVED -> PUBLISHED -> ARCHIVED
# DRAFT -> ARCHIVED (skip)
# Any status can go back to DRAFT (rework)
VALID_TRANSITIONS: dict[models.DocumentStatus, set[models.DocumentStatus]] = {
    models.DocumentStatus.DRAFT: {
        models.DocumentStatus.REVIEW,
        models.DocumentStatus.ARCHIVED,
    },
    models.DocumentStatus.REVIEW: {
        models.DocumentStatus.APPROVED,
        models.DocumentStatus.DRAFT,        # Rework / rejected
    },
    models.DocumentStatus.APPROVED: {
        models.DocumentStatus.PUBLISHED,
        models.DocumentStatus.DRAFT,        # Rework
        models.DocumentStatus.ARCHIVED,
    },
    models.DocumentStatus.PUBLISHED: {
        models.DocumentStatus.DRAFT,        # New version / rework
        models.DocumentStatus.ARCHIVED,
    },
    models.DocumentStatus.ARCHIVED: {
        models.DocumentStatus.DRAFT,        # Reactivate
    },
}


def _check_transition(current: models.DocumentStatus, target: models.DocumentStatus) -> None:
    """Raise 400 if the status transition is not allowed."""
    if target == current:
        return  # no-op
    allowed = VALID_TRANSITIONS.get(current, set())
    if target not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot transition from {current.value} to {target.value}. "
                   f"Allowed: {', '.join(s.value for s in sorted(allowed, key=lambda s: s.value))}",
        )


@router.get("/", response_model=List[schemas.Document])
async def list_documents(
    type: Optional[str] = None,
    status: Optional[models.DocumentStatus] = None,
    linked_control_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    query = db.query(models.Document)
    if type:
        query = query.filter(models.Document.type == type)
    if status:
        query = query.filter(models.Document.status == status)
    if linked_control_id:
        query = query.filter(
            cast(models.Document.control_ids, JSONB).contains([linked_control_id])
        )
    return query.all()

@router.post("/", response_model=schemas.Document)
async def create_document(
    document: schemas.DocumentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to create documents")
        
    db_document = models.Document(**document.model_dump())
    db.add(db_document)
    db.commit()
    db.refresh(db_document)

    log_activity(db, action="created", entity_type="document", entity_id=str(db_document.id), entity_title=db_document.title, user_email=current_user.email)

    return db_document

@router.get("/{document_id}", response_model=schemas.Document)
async def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    doc = db.query(models.Document).filter(models.Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    return doc

@router.put("/{document_id}", response_model=schemas.Document)
async def update_document(
    document_id: int,
    document_update: schemas.DocumentUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    db_document = db.query(models.Document).filter(models.Document.id == document_id).first()
    if not db_document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to update documents")

    update_data = document_update.model_dump(exclude_unset=True)

    # ── Approval guard ──────────────────────────────────────────────
    new_status = update_data.get("status")
    if new_status is not None:
        _check_transition(db_document.status, new_status)

        # Auto-set reviewed_at / reviewed_by when moving to APPROVED
        if new_status == models.DocumentStatus.APPROVED:
            update_data["reviewed_at"] = datetime.now(timezone.utc)
            update_data["reviewed_by"] = current_user.email

        # Clear review metadata if moving back to DRAFT (rework)
        if new_status == models.DocumentStatus.DRAFT:
            update_data.setdefault("reviewed_at", None)
            update_data.setdefault("reviewed_by", None)

    for key, value in update_data.items():
        setattr(db_document, key, value)
    
    db.commit()
    db.refresh(db_document)

    detail = f"status -> {new_status.value}" if new_status else None
    log_activity(db, action="updated", entity_type="document", entity_id=str(db_document.id), entity_title=db_document.title, user_email=current_user.email, details=detail)

    return db_document

@router.delete("/{document_id}")
async def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to delete documents")
        
    db_document = db.query(models.Document).filter(models.Document.id == document_id).first()
    if not db_document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    title = db_document.title
    db.delete(db_document)
    db.commit()

    log_activity(db, action="deleted", entity_type="document", entity_id=str(document_id), entity_title=title, user_email=current_user.email)

    return {"message": "Document deleted successfully"}
