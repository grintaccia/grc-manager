from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
import models, schemas, dependencies
from sqlalchemy import func

router = APIRouter(tags=["Controls"])

@router.get("/", response_model=List[schemas.Control])
async def list_controls(
    domain: Optional[str] = None,
    status: Optional[models.ControlStatus] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    query = db.query(models.Control)
    if domain:
        query = query.filter(models.Control.domain == domain)
    if status:
        query = query.filter(models.Control.status == status)
    return query.all()

@router.get("/evidence-summary", response_model=List[schemas.ControlEvidenceSummary])
async def get_evidence_summary(
    domain: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Return all controls with their evidence count for the Evidence Completeness Dashboard."""
    query = (
        db.query(
            models.Control.id.label("control_id"),
            models.Control.title,
            models.Control.domain,
            models.Control.status,
            func.count(models.Evidence.id).label("evidence_count"),
        )
        .outerjoin(models.Evidence, models.Control.id == models.Evidence.control_id)
        .group_by(models.Control.id, models.Control.title, models.Control.domain, models.Control.status)
    )
    if domain:
        query = query.filter(models.Control.domain == domain)
    query = query.order_by(models.Control.id)
    return query.all()

@router.get("/{control_id}/guidance", response_model=schemas.ControlGuidanceResponse)
async def get_control_guidance(
    control_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Get practical implementation guidance for a specific control."""
    guidance = db.query(models.ControlGuidance).filter(
        models.ControlGuidance.control_id == control_id
    ).first()
    if not guidance:
        raise HTTPException(status_code=404, detail="Guidance not found for this control")
    return guidance

@router.get("/{control_id}", response_model=schemas.Control)
async def get_control(
    control_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    control = db.query(models.Control).filter(models.Control.id == control_id).first()
    if not control:
        raise HTTPException(status_code=404, detail="Control not found")
    return control

@router.put("/{control_id}", response_model=schemas.Control)
async def update_control(
    control_id: str,
    control_update: schemas.ControlUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    control = db.query(models.Control).filter(models.Control.id == control_id).first()
    if not control:
        raise HTTPException(status_code=404, detail="Control not found")
    
    # Only allow Admin or Contributor
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to edit controls")

    update_data = control_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(control, key, value)
    
    db.commit()
    db.refresh(control)
    return control
