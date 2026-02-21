"""
Onboarding — guided first-run wizard for PMI ISO 27001 setup.

Stores org-wide settings in a key-value table (organization_settings).
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
import models, schemas, dependencies
from routers.activity import log_activity

router = APIRouter(tags=["Onboarding"])

ONBOARDING_KEYS = [
    "onboarding_completed",
    "org_name",
    "industry",
    "scope_description",
    "employee_count",
    "certification_target_date",
]


def _get_setting(db: Session, key: str) -> str | None:
    row = db.query(models.OrganizationSetting).filter(
        models.OrganizationSetting.key == key
    ).first()
    return row.value if row else None


def _set_setting(db: Session, key: str, value: str | None):
    row = db.query(models.OrganizationSetting).filter(
        models.OrganizationSetting.key == key
    ).first()
    if row:
        row.value = value
    else:
        db.add(models.OrganizationSetting(key=key, value=value))


@router.get("/status", response_model=schemas.OnboardingStatus)
async def get_onboarding_status(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Check if onboarding has been completed and return stored data."""
    completed = _get_setting(db, "onboarding_completed") == "true"
    data = schemas.OnboardingData(
        org_name=_get_setting(db, "org_name"),
        industry=_get_setting(db, "industry"),
        scope_description=_get_setting(db, "scope_description"),
        employee_count=_get_setting(db, "employee_count"),
        certification_target_date=_get_setting(db, "certification_target_date"),
    )
    return schemas.OnboardingStatus(completed=completed, data=data)


@router.post("/complete", response_model=schemas.OnboardingStatus)
async def complete_onboarding(
    data: schemas.OnboardingData,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Save onboarding data and mark as completed."""
    # Store each field
    if data.org_name is not None:
        _set_setting(db, "org_name", data.org_name)
    if data.industry is not None:
        _set_setting(db, "industry", data.industry)
    if data.scope_description is not None:
        _set_setting(db, "scope_description", data.scope_description)
    if data.employee_count is not None:
        _set_setting(db, "employee_count", data.employee_count)
    if data.certification_target_date is not None:
        _set_setting(db, "certification_target_date", data.certification_target_date)

    # Mark completed
    _set_setting(db, "onboarding_completed", "true")
    db.commit()

    log_activity(
        db,
        action="created",
        entity_type="onboarding",
        entity_id="org",
        entity_title=data.org_name or "Organization",
        user_email=current_user.email,
        details=f"Onboarding completed: {data.org_name}, {data.industry}, {data.employee_count}",
    )

    return await get_onboarding_status(db=db, current_user=current_user)


@router.post("/reset", response_model=schemas.OnboardingStatus)
async def reset_onboarding(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Reset onboarding (for re-running the wizard). Admin only."""
    if current_user.role != models.Role.ADMIN:
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Admin only")

    _set_setting(db, "onboarding_completed", "false")
    db.commit()

    return await get_onboarding_status(db=db, current_user=current_user)
