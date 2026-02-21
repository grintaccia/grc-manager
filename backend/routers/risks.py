from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func as sql_func, cast, text
from sqlalchemy.dialects.postgresql import JSONB
from typing import List, Optional
from datetime import datetime, timedelta, timezone
from database import get_db
import models, schemas, dependencies
from routers.activity import log_activity

router = APIRouter(tags=["Risks"])

def generate_risk_id(db: Session) -> str:
    """Generate next available risk ID using MAX query for thread safety."""
    result = db.query(sql_func.max(models.Risk.id)).scalar()
    next_num = (result or 0) + 1
    return f"RISK-{next_num:03d}"

@router.get("/", response_model=List[schemas.Risk])
async def list_risks(
    status: Optional[models.RiskStatus] = None,
    risk_category_id: Optional[int] = None,
    treatment_option: Optional[models.TreatmentOption] = None,
    linked_control_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """List all risks with optional filters.
    
    Use linked_control_id to find risks that reference a specific Annex A control
    in their controls_annex_a JSON array.
    """
    query = db.query(models.Risk)
    
    if status:
        query = query.filter(models.Risk.status == status)
    if risk_category_id:
        query = query.filter(models.Risk.risk_category_id == risk_category_id)
    if treatment_option:
        query = query.filter(models.Risk.treatment_option == treatment_option)
    if linked_control_id:
        # Filter risks where controls_annex_a JSON array contains the control ID
        query = query.filter(
            cast(models.Risk.controls_annex_a, JSONB).contains([linked_control_id])
        )
    
    return query.all()

@router.post("/", response_model=schemas.Risk)
async def create_risk(
    risk: schemas.RiskCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Create a new risk"""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to create risks")
    
    risk_data = risk.model_dump()
    
    # Auto-generate risk_id
    risk_data['risk_id'] = generate_risk_id(db)
    
    # Calculate risk_level
    risk_data['risk_level'] = risk_data['likelihood'] * risk_data['impact']
    
    # Calculate residual_risk if residual values provided
    if risk_data.get('residual_likelihood') and risk_data.get('residual_impact'):
        risk_data['residual_risk'] = risk_data['residual_likelihood'] * risk_data['residual_impact']
    
    db_risk = models.Risk(**risk_data)
    db.add(db_risk)
    db.commit()
    db.refresh(db_risk)

    log_activity(
        db,
        action="created",
        entity_type="risk",
        entity_id=str(db_risk.id),
        entity_title=f"{db_risk.risk_id} — {db_risk.title}",
        user_email=current_user.email,
    )

    return db_risk

@router.get("/{risk_id}", response_model=schemas.Risk)
async def get_risk(
    risk_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Get a specific risk by ID"""
    risk = db.query(models.Risk).filter(models.Risk.id == risk_id).first()
    if not risk:
        raise HTTPException(status_code=404, detail="Risk not found")
    return risk

@router.put("/{risk_id}", response_model=schemas.Risk)
async def update_risk(
    risk_id: int,
    risk_update: schemas.RiskUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Update a risk"""
    db_risk = db.query(models.Risk).filter(models.Risk.id == risk_id).first()
    if not db_risk:
        raise HTTPException(status_code=404, detail="Risk not found")
    
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to update risks")

    update_data = risk_update.model_dump(exclude_unset=True)
    
    # Recalculate risk_level if likelihood or impact changes
    if 'likelihood' in update_data or 'impact' in update_data:
        likelihood = update_data.get('likelihood', db_risk.likelihood)
        impact = update_data.get('impact', db_risk.impact)
        update_data['risk_level'] = likelihood * impact
    
    # Recalculate residual_risk if residual values change
    if 'residual_likelihood' in update_data or 'residual_impact' in update_data:
        res_likelihood = update_data.get('residual_likelihood', db_risk.residual_likelihood)
        res_impact = update_data.get('residual_impact', db_risk.residual_impact)
        if res_likelihood and res_impact:
            update_data['residual_risk'] = res_likelihood * res_impact

    for key, value in update_data.items():
        setattr(db_risk, key, value)
    
    db.commit()
    db.refresh(db_risk)

    log_activity(
        db,
        action="updated",
        entity_type="risk",
        entity_id=str(db_risk.id),
        entity_title=f"{db_risk.risk_id} — {db_risk.title}",
        user_email=current_user.email,
    )

    return db_risk

@router.post("/{risk_id}/review", response_model=schemas.Risk)
async def mark_risk_reviewed(
    risk_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Mark a risk as reviewed — sets last_reviewed_at/by and advances
    next_review_date forward by the same interval (or defaults to +1 year)."""
    db_risk = db.query(models.Risk).filter(models.Risk.id == risk_id).first()
    if not db_risk:
        raise HTTPException(status_code=404, detail="Risk not found")

    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to review risks")

    now = datetime.now(timezone.utc)
    db_risk.last_reviewed_at = now
    db_risk.last_reviewed_by = current_user.email

    # Advance next_review_date: keep the same interval, or default to +365 days
    if db_risk.next_review_date:
        db_risk.next_review_date = now + timedelta(days=365)
    # else: user hasn't set a review date, leave it as None

    db.commit()
    db.refresh(db_risk)

    log_activity(
        db,
        action="reviewed",
        entity_type="risk",
        entity_id=str(db_risk.id),
        entity_title=f"{db_risk.risk_id} — {db_risk.title}",
        user_email=current_user.email,
        details="Risk review completed",
    )

    return db_risk

@router.delete("/{risk_id}")
async def delete_risk(
    risk_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Delete a risk"""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to delete risks")
    
    db_risk = db.query(models.Risk).filter(models.Risk.id == risk_id).first()
    if not db_risk:
        raise HTTPException(status_code=404, detail="Risk not found")

    risk_label = f"{db_risk.risk_id} — {db_risk.title}"
    db.delete(db_risk)
    db.commit()

    log_activity(
        db,
        action="deleted",
        entity_type="risk",
        entity_id=str(risk_id),
        entity_title=risk_label,
        user_email=current_user.email,
    )

    return {"message": "Risk deleted successfully"}
