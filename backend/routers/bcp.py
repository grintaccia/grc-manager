"""Business Continuity Planning — CRUD endpoints for BCP scenarios (ISO 27001 A.5.29, A.5.30)."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, timezone
from database import get_db
from routers.activity import log_activity
import models, schemas, dependencies

router = APIRouter(tags=["Business Continuity"])


def _generate_scenario_number(db: Session) -> str:
    """Generate next scenario number like BCP-001, BCP-002, etc."""
    last = db.query(func.max(models.BCPScenario.id)).scalar() or 0
    return f"BCP-{last + 1:03d}"


@router.get("", response_model=List[schemas.BCPScenario])
async def list_scenarios(
    status: Optional[str] = None,
    priority: Optional[str] = None,
    category: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """List all BCP scenarios with optional filters."""
    query = db.query(models.BCPScenario).order_by(models.BCPScenario.id.desc())
    if status:
        try:
            status_enum = models.BCPStatus(status)
            query = query.filter(models.BCPScenario.status == status_enum)
        except ValueError:
            pass
    if priority:
        try:
            priority_enum = models.BCPPriority(priority)
            query = query.filter(models.BCPScenario.priority == priority_enum)
        except ValueError:
            pass
    if category:
        try:
            category_enum = models.BCPCategory(category)
            query = query.filter(models.BCPScenario.category == category_enum)
        except ValueError:
            pass
    return query.all()


@router.post("", response_model=schemas.BCPScenario, status_code=201)
async def create_scenario(
    scenario_in: schemas.BCPScenarioCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Create a new BCP scenario."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    data = scenario_in.model_dump()
    data["scenario_number"] = _generate_scenario_number(db)

    db_scenario = models.BCPScenario(**data)
    db.add(db_scenario)
    db.commit()
    db.refresh(db_scenario)

    log_activity(
        db,
        action="created",
        entity_type="bcp_scenario",
        entity_id=str(db_scenario.id),
        entity_title=f"{db_scenario.scenario_number}: {db_scenario.name}",
        user_email=current_user.email,
    )
    return db_scenario


@router.get("/{scenario_id}", response_model=schemas.BCPScenario)
async def get_scenario(
    scenario_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Get a single BCP scenario by ID."""
    scenario = db.query(models.BCPScenario).filter(models.BCPScenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="BCP scenario not found")
    return scenario


@router.put("/{scenario_id}", response_model=schemas.BCPScenario)
async def update_scenario(
    scenario_id: int,
    scenario_in: schemas.BCPScenarioUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Update a BCP scenario. Auto-sets last_tested when test_result changes."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    scenario = db.query(models.BCPScenario).filter(models.BCPScenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="BCP scenario not found")

    update_data = scenario_in.model_dump(exclude_unset=True)

    # Auto-set last_tested and status when test_result is recorded
    new_test_result = update_data.get("test_result")
    if new_test_result and new_test_result != scenario.test_result:
        update_data["last_tested"] = datetime.now(timezone.utc)
        # Auto-transition status to TESTED if currently APPROVED or DRAFT
        if scenario.status in (models.BCPStatus.DRAFT, models.BCPStatus.APPROVED):
            update_data.setdefault("status", models.BCPStatus.TESTED)

    for key, value in update_data.items():
        setattr(scenario, key, value)

    db.commit()
    db.refresh(scenario)

    log_activity(
        db,
        action="updated",
        entity_type="bcp_scenario",
        entity_id=str(scenario.id),
        entity_title=f"{scenario.scenario_number}: {scenario.name}",
        user_email=current_user.email,
    )
    return scenario


@router.delete("/{scenario_id}")
async def delete_scenario(
    scenario_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Delete a BCP scenario."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    scenario = db.query(models.BCPScenario).filter(models.BCPScenario.id == scenario_id).first()
    if not scenario:
        raise HTTPException(status_code=404, detail="BCP scenario not found")

    title = f"{scenario.scenario_number}: {scenario.name}"
    db.delete(scenario)
    db.commit()

    log_activity(
        db,
        action="deleted",
        entity_type="bcp_scenario",
        entity_id=str(scenario_id),
        entity_title=title,
        user_email=current_user.email,
    )
    return {"message": "BCP scenario deleted successfully"}
