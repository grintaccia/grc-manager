from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models, schemas, dependencies

router = APIRouter(tags=["Risk Owners"])

@router.get("/", response_model=List[schemas.RiskOwner])
async def list_risk_owners(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """List all risk owners"""
    return db.query(models.RiskOwner).all()

@router.post("/", response_model=schemas.RiskOwner)
async def create_risk_owner(
    owner: schemas.RiskOwnerCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Create a new risk owner"""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Check if owner already exists
    existing = db.query(models.RiskOwner).filter(
        models.RiskOwner.name == owner.name
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Risk owner already exists")
    
    db_owner = models.RiskOwner(**owner.model_dump())
    db.add(db_owner)
    db.commit()
    db.refresh(db_owner)
    return db_owner

@router.put("/{owner_id}", response_model=schemas.RiskOwner)
async def update_risk_owner(
    owner_id: int,
    owner: schemas.RiskOwnerUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Update a risk owner"""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_owner = db.query(models.RiskOwner).filter(
        models.RiskOwner.id == owner_id
    ).first()
    if not db_owner:
        raise HTTPException(status_code=404, detail="Risk owner not found")
    
    for key, value in owner.model_dump(exclude_unset=True).items():
        setattr(db_owner, key, value)
    
    db.commit()
    db.refresh(db_owner)
    return db_owner

@router.delete("/{owner_id}")
async def delete_risk_owner(
    owner_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Delete a risk owner"""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_owner = db.query(models.RiskOwner).filter(
        models.RiskOwner.id == owner_id
    ).first()
    if not db_owner:
        raise HTTPException(status_code=404, detail="Risk owner not found")
    
    # Check if any risks use this owner
    risks_count = db.query(models.Risk).filter(
        models.Risk.risk_owner_id == owner_id
    ).count()
    if risks_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete risk owner: {risks_count} risks are assigned to them"
        )
    
    db.delete(db_owner)
    db.commit()
    return {"message": "Risk owner deleted successfully"}
