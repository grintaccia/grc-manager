from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
import models, schemas, dependencies

router = APIRouter(tags=["Assets"])

@router.get("/", response_model=List[schemas.Asset])
async def list_assets(
    type: Optional[models.AssetType] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    query = db.query(models.Asset)
    if type:
        query = query.filter(models.Asset.type == type)
    return query.all()

@router.post("/", response_model=schemas.Asset)
async def create_asset(
    asset: schemas.AssetCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to create assets")
        
    db_asset = models.Asset(**asset.model_dump())
    db.add(db_asset)
    db.commit()
    db.refresh(db_asset)
    return db_asset

@router.get("/{asset_id}", response_model=schemas.Asset)
async def get_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    return asset

@router.put("/{asset_id}", response_model=schemas.Asset)
async def update_asset(
    asset_id: int,
    asset_update: schemas.AssetUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    db_asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not db_asset:
        raise HTTPException(status_code=404, detail="Asset not found")
        
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to update assets")

    update_data = asset_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_asset, key, value)
    
    db.commit()
    db.refresh(db_asset)
    return db_asset

@router.delete("/{asset_id}")
async def delete_asset(
    asset_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to delete assets")
        
    db_asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not db_asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    
    # Check if asset has linked risks
    linked_risks_count = db.query(models.Risk).filter(models.Risk.asset_id == asset_id).count()
    if linked_risks_count > 0:
        raise HTTPException(
            status_code=400, 
            detail=f"Cannot delete asset. It has {linked_risks_count} linked risk(s). Remove the risks first."
        )
    
    db.delete(db_asset)
    db.commit()
    return {"message": "Asset deleted successfully"}
