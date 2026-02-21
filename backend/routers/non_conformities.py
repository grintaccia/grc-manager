from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, timezone
from database import get_db
from routers.activity import log_activity
import models, schemas, dependencies

router = APIRouter(tags=["Non-Conformities"])


def _generate_nc_number(db: Session) -> str:
    """Generate next NC number like NC-001, NC-002, etc."""
    last = db.query(func.max(models.NonConformity.id)).scalar() or 0
    return f"NC-{last + 1:03d}"


@router.get("", response_model=List[schemas.NonConformity])
async def list_non_conformities(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    query = db.query(models.NonConformity).order_by(models.NonConformity.created_at.desc())
    if status:
        try:
            status_enum = models.NCStatus(status)
            query = query.filter(models.NonConformity.status == status_enum)
        except ValueError:
            pass
    if severity:
        try:
            severity_enum = models.NCSeverity(severity)
            query = query.filter(models.NonConformity.severity == severity_enum)
        except ValueError:
            pass
    return query.all()


@router.post("", response_model=schemas.NonConformity, status_code=201)
async def create_non_conformity(
    nc_in: schemas.NonConformityCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    # Validate finding_id if provided
    if nc_in.finding_id:
        finding = db.query(models.AuditFinding).filter(
            models.AuditFinding.id == nc_in.finding_id
        ).first()
        if not finding:
            raise HTTPException(status_code=404, detail="Finding not found")
    data = nc_in.model_dump()
    data["nc_number"] = _generate_nc_number(db)
    db_nc = models.NonConformity(**data)
    db.add(db_nc)
    db.commit()
    db.refresh(db_nc)
    log_activity(db, action="created", entity_type="non_conformity", entity_id=db_nc.id,
                 entity_title=f"{db_nc.nc_number}: {db_nc.title}", user_email=current_user.email)
    return db_nc


@router.get("/{nc_id}", response_model=schemas.NonConformity)
async def get_non_conformity(
    nc_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    nc = db.query(models.NonConformity).filter(models.NonConformity.id == nc_id).first()
    if not nc:
        raise HTTPException(status_code=404, detail="Non-conformity not found")
    return nc


@router.put("/{nc_id}", response_model=schemas.NonConformity)
async def update_non_conformity(
    nc_id: int,
    nc_in: schemas.NonConformityUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    nc = db.query(models.NonConformity).filter(models.NonConformity.id == nc_id).first()
    if not nc:
        raise HTTPException(status_code=404, detail="Non-conformity not found")
    update_data = nc_in.model_dump(exclude_unset=True)
    # Auto-set closed_at when status changes to CLOSED
    if update_data.get("status") == models.NCStatus.CLOSED and nc.status != models.NCStatus.CLOSED:
        update_data["closed_at"] = datetime.now(timezone.utc)
    # Clear closed_at if re-opened
    if update_data.get("status") and update_data["status"] != models.NCStatus.CLOSED:
        update_data["closed_at"] = None
    for key, value in update_data.items():
        setattr(nc, key, value)
    db.commit()
    db.refresh(nc)
    log_activity(db, action="updated", entity_type="non_conformity", entity_id=nc.id,
                 entity_title=f"{nc.nc_number}: {nc.title}", user_email=current_user.email)
    return nc


@router.delete("/{nc_id}")
async def delete_non_conformity(
    nc_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    nc = db.query(models.NonConformity).filter(models.NonConformity.id == nc_id).first()
    if not nc:
        raise HTTPException(status_code=404, detail="Non-conformity not found")
    title = f"{nc.nc_number}: {nc.title}"
    db.delete(nc)
    db.commit()
    log_activity(db, action="deleted", entity_type="non_conformity", entity_id=nc_id,
                 entity_title=title, user_email=current_user.email)
    return {"message": "Non-conformity deleted successfully"}
