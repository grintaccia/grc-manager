"""Training Management — campaign and record endpoints (ISO 27001 A.6.3)."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, case, distinct
from typing import List, Optional
from datetime import datetime, timezone
from database import get_db
from routers.activity import log_activity
import models, schemas, dependencies

router = APIRouter(tags=["Training"])


# ── Campaigns ───────────────────────────────────────────────────────

@router.get("/campaigns", response_model=List[schemas.TrainingCampaignSummary])
async def list_campaigns(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Return distinct campaigns with aggregate stats."""
    rows = (
        db.query(
            models.TrainingRecord.campaign_name,
            func.count(models.TrainingRecord.id).label("total"),
            func.sum(case((models.TrainingRecord.status == "Assigned", 1), else_=0)).label("assigned"),
            func.sum(case((models.TrainingRecord.status == "Completed", 1), else_=0)).label("completed"),
            func.sum(case((models.TrainingRecord.status == "Overdue", 1), else_=0)).label("overdue"),
            func.min(models.TrainingRecord.due_date).label("earliest_due"),
        )
        .group_by(models.TrainingRecord.campaign_name)
        .all()
    )

    return [
        schemas.TrainingCampaignSummary(
            campaign_name=r.campaign_name,
            total=r.total,
            assigned=r.assigned,
            completed=r.completed,
            overdue=r.overdue,
            due_date=r.earliest_due,
        )
        for r in rows
    ]


@router.post("/campaigns", response_model=dict)
async def create_campaign(
    payload: schemas.TrainingCampaignCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Create a new training campaign. If person_ids provided, assign only to those; otherwise assign to all active people."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Check if campaign already exists
    exists = (
        db.query(models.TrainingRecord)
        .filter(models.TrainingRecord.campaign_name == payload.campaign_name)
        .first()
    )
    if exists:
        raise HTTPException(
            status_code=409,
            detail=f"Campaign '{payload.campaign_name}' already exists",
        )

    if payload.person_ids is not None:
        # Assign to specific people
        people = (
            db.query(models.Person)
            .filter(models.Person.id.in_(payload.person_ids), models.Person.status == "active")
            .all()
        )
        if not people:
            raise HTTPException(status_code=400, detail="No valid active people found for the given IDs")
    else:
        # Assign to all active people
        people = (
            db.query(models.Person)
            .filter(models.Person.status == "active")
            .all()
        )
        if not people:
            raise HTTPException(status_code=400, detail="No active people to assign")

    for person in people:
        record = models.TrainingRecord(
            person_id=person.id,
            campaign_name=payload.campaign_name,
            status="Assigned",
            due_date=payload.due_date,
        )
        db.add(record)

    db.commit()

    log_activity(
        db,
        action="created",
        entity_type="training_campaign",
        entity_id=payload.campaign_name,
        entity_title=payload.campaign_name,
        user_email=current_user.email,
        details=f"Assigned to {len(people)} people",
    )

    return {
        "message": f"Campaign '{payload.campaign_name}' created and assigned to {len(people)} people",
        "assigned_count": len(people),
    }


@router.delete("/campaigns/{campaign_name}")
async def delete_campaign(
    campaign_name: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Delete a campaign and all its records."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    count = (
        db.query(models.TrainingRecord)
        .filter(models.TrainingRecord.campaign_name == campaign_name)
        .delete()
    )
    if count == 0:
        raise HTTPException(status_code=404, detail="Campaign not found")

    db.commit()

    log_activity(
        db,
        action="deleted",
        entity_type="training_campaign",
        entity_id=campaign_name,
        entity_title=campaign_name,
        user_email=current_user.email,
        details=f"Deleted {count} records",
    )

    return {"message": f"Campaign '{campaign_name}' deleted ({count} records removed)"}


@router.post("/campaigns/{campaign_name}/assign", response_model=dict)
async def assign_people_to_campaign(
    campaign_name: str,
    payload: schemas.TrainingCampaignAssign,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Add people to an existing campaign (skips already-assigned)."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Verify campaign exists
    campaign_exists = (
        db.query(models.TrainingRecord)
        .filter(models.TrainingRecord.campaign_name == campaign_name)
        .first()
    )
    if not campaign_exists:
        raise HTTPException(status_code=404, detail="Campaign not found")

    # Get the campaign's due_date from existing records (use first record's due_date)
    due_date = campaign_exists.due_date

    # Find already-assigned person_ids for this campaign
    already_assigned = set(
        pid
        for (pid,) in db.query(models.TrainingRecord.person_id).filter(
            models.TrainingRecord.campaign_name == campaign_name
        ).all()
    )

    new_ids = [pid for pid in payload.person_ids if pid not in already_assigned]
    if not new_ids:
        return {"message": "All selected people are already assigned", "assigned_count": 0}

    # Verify people exist and are active
    people = (
        db.query(models.Person)
        .filter(models.Person.id.in_(new_ids), models.Person.status == "active")
        .all()
    )
    if not people:
        raise HTTPException(status_code=400, detail="No valid active people found")

    for person in people:
        record = models.TrainingRecord(
            person_id=person.id,
            campaign_name=campaign_name,
            status="Assigned",
            due_date=due_date,
        )
        db.add(record)

    db.commit()

    log_activity(
        db,
        action="updated",
        entity_type="training_campaign",
        entity_id=campaign_name,
        entity_title=campaign_name,
        user_email=current_user.email,
        details=f"Added {len(people)} people",
    )

    return {
        "message": f"{len(people)} people added to '{campaign_name}'",
        "assigned_count": len(people),
    }


# ── Records ─────────────────────────────────────────────────────────

@router.get("/records", response_model=List[schemas.TrainingRecordWithPerson])
async def list_records(
    campaign: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """List training records with person info, filterable by campaign/status."""
    q = db.query(models.TrainingRecord).options(joinedload(models.TrainingRecord.person))

    if campaign:
        q = q.filter(models.TrainingRecord.campaign_name == campaign)
    if status:
        q = q.filter(models.TrainingRecord.status == status)

    records = q.order_by(models.TrainingRecord.id).all()

    return [
        schemas.TrainingRecordWithPerson(
            id=r.id,
            person_id=r.person_id,
            campaign_name=r.campaign_name,
            status=r.status,
            due_date=r.due_date,
            completed_at=r.completed_at,
            person_name=r.person.full_name if r.person else "Unknown",
            person_email=r.person.email if r.person else "",
            department=r.person.department if r.person else None,
        )
        for r in records
    ]


@router.put("/records/{record_id}", response_model=schemas.TrainingRecordWithPerson)
async def update_record(
    record_id: int,
    payload: schemas.TrainingRecordUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Update a training record (mark complete, change status, etc.)."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    record = (
        db.query(models.TrainingRecord)
        .options(joinedload(models.TrainingRecord.person))
        .filter(models.TrainingRecord.id == record_id)
        .first()
    )
    if not record:
        raise HTTPException(status_code=404, detail="Training record not found")

    update_data = payload.model_dump(exclude_unset=True)

    # Auto-set completed_at when marking as Completed
    if update_data.get("status") == "Completed" and not record.completed_at:
        update_data["completed_at"] = datetime.now(timezone.utc)

    # Clear completed_at if reverting from Completed
    if update_data.get("status") in ("Assigned", "Overdue") and record.status == "Completed":
        update_data["completed_at"] = None

    for key, value in update_data.items():
        setattr(record, key, value)

    db.commit()
    db.refresh(record)

    log_activity(
        db,
        action="updated",
        entity_type="training_record",
        entity_id=record.id,
        entity_title=f"{record.campaign_name} - {record.person.full_name if record.person else 'Unknown'}",
        user_email=current_user.email,
        details=f"Status: {record.status}",
    )

    return schemas.TrainingRecordWithPerson(
        id=record.id,
        person_id=record.person_id,
        campaign_name=record.campaign_name,
        status=record.status,
        due_date=record.due_date,
        completed_at=record.completed_at,
        person_name=record.person.full_name if record.person else "Unknown",
        person_email=record.person.email if record.person else "",
        department=record.person.department if record.person else None,
    )


@router.delete("/records/{record_id}")
async def delete_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Delete a single training record."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    record = db.query(models.TrainingRecord).filter(models.TrainingRecord.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Training record not found")

    title = f"{record.campaign_name} - record #{record.id}"
    db.delete(record)
    db.commit()

    log_activity(
        db,
        action="deleted",
        entity_type="training_record",
        entity_id=record_id,
        entity_title=title,
        user_email=current_user.email,
    )

    return {"message": "Training record deleted"}
