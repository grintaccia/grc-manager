from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import text
from typing import List, Optional
from database import get_db
import models, schemas, dependencies

router = APIRouter(tags=["SoA"])

def _get_risk_count_map(db: Session) -> dict[str, int]:
    """Build a mapping of control_id → number of linked risks.
    
    Scans the controls_annex_a JSON array across all risks using
    PostgreSQL jsonb_array_elements_text for efficient unnesting.
    """
    rows = db.execute(text(
        "SELECT elem AS control_id, COUNT(*)::int AS risk_count "
        "FROM risks, jsonb_array_elements_text("
        "  CASE WHEN controls_annex_a IS NOT NULL "
        "       AND jsonb_typeof(controls_annex_a::jsonb) = 'array' "
        "       THEN controls_annex_a::jsonb "
        "       ELSE '[]'::jsonb END"
        ") AS elem "
        "GROUP BY elem"
    )).fetchall()
    return {row[0]: row[1] for row in rows}

# Endpoints
@router.get("/", response_model=List[schemas.ControlWithSoA])
async def list_soa_matrix(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    controls = db.query(models.Control).all()
    risk_count_map = _get_risk_count_map(db)
    
    result = []
    for c in controls:
        entry = schemas.ControlWithSoA.model_validate(c, from_attributes=True)
        entry.risk_count = risk_count_map.get(c.id, 0)
        result.append(entry)
    
    return result

@router.put("/{control_id}", response_model=schemas.SoAEntry)
async def update_soa_entry(
    control_id: str,
    soa_update: schemas.SoAEntryUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to update SoA")
        
    # Check if entry exists
    db_entry = db.query(models.SoAEntry).filter(models.SoAEntry.control_id == control_id).first()
    
    if not db_entry:
        # Create new entry if it doesn't exist
        db_entry = models.SoAEntry(control_id=control_id, **soa_update.model_dump())
        db.add(db_entry)
    else:
        # Update existing
        update_data = soa_update.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(db_entry, key, value)
    
    db.commit()
    db.refresh(db_entry)
    return db_entry

@router.get("/stats", response_model=schemas.SoAStats)
async def get_soa_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    total = db.query(models.Control).count()
    
    # We assume controls without an explicit SoAEntry are applicable by default (per model default)
    # But for stats, it's better to be explicit.
    # Actually, the requirement is to show progress.
    
    entries = db.query(models.SoAEntry).all()
    
    excluded = sum(1 for e in entries if not e.is_applicable)
    applicable = total - excluded
    
    # Count 'implemented' as those with non-empty implementation details
    implemented = sum(1 for e in entries if e.is_applicable and e.implementation_details and len(e.implementation_details.strip()) > 0)
    
    return {
        "total_controls": total,
        "applicable_count": applicable,
        "excluded_count": excluded,
        "implemented_count": implemented
    }
