"""Incident Management — CRUD endpoints for security incidents (ISO 27001 Annex A.5.24-A.5.28)."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, timezone
from database import get_db
from routers.activity import log_activity
import models, schemas, dependencies

router = APIRouter(tags=["Incidents"])


def _generate_incident_number(db: Session) -> str:
    """Generate next incident number like INC-001, INC-002, etc."""
    last = db.query(func.max(models.Incident.id)).scalar() or 0
    return f"INC-{last + 1:03d}"


# ── Valid status transitions ────────────────────────────────────────
VALID_TRANSITIONS = {
    models.IncidentStatus.REPORTED: [
        models.IncidentStatus.INVESTIGATING,
        models.IncidentStatus.CONTAINED,
        models.IncidentStatus.CLOSED,
    ],
    models.IncidentStatus.INVESTIGATING: [
        models.IncidentStatus.CONTAINED,
        models.IncidentStatus.RESOLVED,
        models.IncidentStatus.CLOSED,
    ],
    models.IncidentStatus.CONTAINED: [
        models.IncidentStatus.RESOLVED,
        models.IncidentStatus.INVESTIGATING,
        models.IncidentStatus.CLOSED,
    ],
    models.IncidentStatus.RESOLVED: [
        models.IncidentStatus.CLOSED,
        models.IncidentStatus.INVESTIGATING,  # re-open
    ],
    models.IncidentStatus.CLOSED: [
        models.IncidentStatus.INVESTIGATING,  # re-open
    ],
}


@router.get("", response_model=List[schemas.Incident])
async def list_incidents(
    status: Optional[str] = None,
    severity: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """List all incidents with optional filters."""
    query = db.query(models.Incident).order_by(models.Incident.reported_at.desc())
    if status:
        try:
            status_enum = models.IncidentStatus(status)
            query = query.filter(models.Incident.status == status_enum)
        except ValueError:
            pass
    if severity:
        try:
            severity_enum = models.IncidentSeverity(severity)
            query = query.filter(models.Incident.severity == severity_enum)
        except ValueError:
            pass
    if category:
        try:
            category_enum = models.IncidentCategory(category)
            query = query.filter(models.Incident.category == category_enum)
        except ValueError:
            pass
    return query.all()


@router.post("", response_model=schemas.Incident, status_code=201)
async def create_incident(
    incident_in: schemas.IncidentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Create a new security incident."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Validate related NC if provided
    if incident_in.related_nc_id:
        nc = db.query(models.NonConformity).filter(
            models.NonConformity.id == incident_in.related_nc_id
        ).first()
        if not nc:
            raise HTTPException(status_code=404, detail="Related non-conformity not found")

    data = incident_in.model_dump()
    data["incident_number"] = _generate_incident_number(db)
    # Default reported_by to current user if not specified
    if not data.get("reported_by"):
        data["reported_by"] = current_user.email

    db_incident = models.Incident(**data)
    db.add(db_incident)
    db.commit()
    db.refresh(db_incident)

    log_activity(
        db,
        action="created",
        entity_type="incident",
        entity_id=str(db_incident.id),
        entity_title=f"{db_incident.incident_number}: {db_incident.title}",
        user_email=current_user.email,
    )
    return db_incident


@router.get("/{incident_id}", response_model=schemas.Incident)
async def get_incident(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Get a single incident by ID."""
    incident = db.query(models.Incident).filter(models.Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incident


@router.put("/{incident_id}", response_model=schemas.Incident)
async def update_incident(
    incident_id: int,
    incident_in: schemas.IncidentUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Update an incident. Enforces valid status transitions and auto-sets timestamps."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    incident = db.query(models.Incident).filter(models.Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    update_data = incident_in.model_dump(exclude_unset=True)

    # Validate status transition
    new_status = update_data.get("status")
    if new_status and new_status != incident.status:
        allowed = VALID_TRANSITIONS.get(incident.status, [])
        if new_status not in allowed:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot transition from {incident.status.value} to {new_status.value}. "
                       f"Allowed: {[s.value for s in allowed]}"
            )
        # Auto-set timestamps on status transitions
        now = datetime.now(timezone.utc)
        if new_status == models.IncidentStatus.CONTAINED:
            update_data["contained_at"] = now
        elif new_status == models.IncidentStatus.RESOLVED:
            update_data["resolved_at"] = now
        elif new_status == models.IncidentStatus.CLOSED:
            update_data["closed_at"] = now
        # Clear downstream timestamps on re-open
        if new_status == models.IncidentStatus.INVESTIGATING:
            update_data.setdefault("contained_at", None)
            update_data.setdefault("resolved_at", None)
            update_data.setdefault("closed_at", None)

    # Validate related NC if being set
    if "related_nc_id" in update_data and update_data["related_nc_id"] is not None:
        nc = db.query(models.NonConformity).filter(
            models.NonConformity.id == update_data["related_nc_id"]
        ).first()
        if not nc:
            raise HTTPException(status_code=404, detail="Related non-conformity not found")

    for key, value in update_data.items():
        setattr(incident, key, value)

    db.commit()
    db.refresh(incident)

    log_activity(
        db,
        action="updated",
        entity_type="incident",
        entity_id=str(incident.id),
        entity_title=f"{incident.incident_number}: {incident.title}",
        user_email=current_user.email,
    )
    return incident


@router.delete("/{incident_id}")
async def delete_incident(
    incident_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Delete an incident."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    incident = db.query(models.Incident).filter(models.Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    title = f"{incident.incident_number}: {incident.title}"
    db.delete(incident)
    db.commit()

    log_activity(
        db,
        action="deleted",
        entity_type="incident",
        entity_id=str(incident_id),
        entity_title=title,
        user_email=current_user.email,
    )
    return {"message": "Incident deleted successfully"}
