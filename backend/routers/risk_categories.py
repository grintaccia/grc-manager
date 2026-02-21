from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
import models, schemas, dependencies

router = APIRouter(tags=["Risk Categories"])

@router.get("/", response_model=List[schemas.RiskCategory])
async def list_risk_categories(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """List all risk categories"""
    return db.query(models.RiskCategory).all()

@router.post("/", response_model=schemas.RiskCategory)
async def create_risk_category(
    category: schemas.RiskCategoryCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Create a new risk category"""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Check if category already exists
    existing = db.query(models.RiskCategory).filter(
        models.RiskCategory.name == category.name
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Category already exists")
    
    db_category = models.RiskCategory(**category.model_dump())
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category

@router.put("/{category_id}", response_model=schemas.RiskCategory)
async def update_risk_category(
    category_id: int,
    category: schemas.RiskCategoryUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Update a risk category"""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_category = db.query(models.RiskCategory).filter(
        models.RiskCategory.id == category_id
    ).first()
    if not db_category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    for key, value in category.model_dump(exclude_unset=True).items():
        setattr(db_category, key, value)
    
    db.commit()
    db.refresh(db_category)
    return db_category

@router.delete("/{category_id}")
async def delete_risk_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    """Delete a risk category"""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_category = db.query(models.RiskCategory).filter(
        models.RiskCategory.id == category_id
    ).first()
    if not db_category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    # Check if any risks use this category
    risks_count = db.query(models.Risk).filter(
        models.Risk.risk_category_id == category_id
    ).count()
    if risks_count > 0:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot delete category: {risks_count} risks are using it"
        )
    
    db.delete(db_category)
    db.commit()
    return {"message": "Category deleted successfully"}
