"""
Compliance Timeline — visual milestone tracker toward ISO 27001 certification.

14 pre-seeded milestones, 10 with auto-progress calculated from live system data.
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func as sqlfunc
from typing import List
from database import get_db
import models, schemas, dependencies
from routers.activity import log_activity

router = APIRouter(tags=["Compliance Timeline"])


# ── Auto-progress calculators ────────────────────────────────────────

def _calc_assets(db: Session) -> tuple[int, str]:
    """Asset Inventory: % done = min(count/10, 100). PMIs need ~10 assets."""
    total = db.query(sqlfunc.count(models.Asset.id)).scalar() or 0
    target = 10
    pct = min(int(total / target * 100), 100)
    return pct, f"{total} assets registered (target: {target}+)"

def _calc_risks(db: Session) -> tuple[int, str]:
    """Risk Assessment: % of risks that have been assessed (likelihood+impact set, not UNPLANNED)."""
    total = db.query(sqlfunc.count(models.Risk.id)).scalar() or 0
    if total == 0:
        return 0, "No risks registered yet"
    assessed = db.query(sqlfunc.count(models.Risk.id)).filter(
        models.Risk.status != models.RiskStatus.UNPLANNED
    ).scalar() or 0
    pct = int(assessed / total * 100)
    return pct, f"{assessed} of {total} risks assessed"

def _calc_risk_treatment(db: Session) -> tuple[int, str]:
    """Risk Treatment: % of risks with treatment_option != TBD."""
    total = db.query(sqlfunc.count(models.Risk.id)).scalar() or 0
    if total == 0:
        return 0, "No risks registered yet"
    treated = db.query(sqlfunc.count(models.Risk.id)).filter(
        models.Risk.treatment_option != models.TreatmentOption.TBD
    ).scalar() or 0
    pct = int(treated / total * 100)
    return pct, f"{treated} of {total} risks treated"

def _calc_soa(db: Session) -> tuple[int, str]:
    """SoA: % of controls with SoA entry having non-empty implementation_details."""
    total = 93
    done = db.query(sqlfunc.count(models.SoAEntry.id)).filter(
        models.SoAEntry.is_applicable == True,
        sqlfunc.length(sqlfunc.trim(models.SoAEntry.implementation_details)) > 0
    ).scalar() or 0
    pct = int(done / total * 100)
    return pct, f"{done} of {total} controls documented in SoA"

def _calc_controls(db: Session) -> tuple[int, str]:
    """Controls Implementation: % of controls not NOT_STARTED."""
    total = db.query(sqlfunc.count(models.Control.id)).scalar() or 0
    if total == 0:
        return 0, "No controls"
    implemented = db.query(sqlfunc.count(models.Control.id)).filter(
        models.Control.status != models.ControlStatus.NOT_STARTED
    ).scalar() or 0
    pct = int(implemented / total * 100)
    return pct, f"{implemented} of {total} controls started"

def _calc_documents(db: Session) -> tuple[int, str]:
    """Documentation: % of documents in APPROVED or PUBLISHED status."""
    total = db.query(sqlfunc.count(models.Document.id)).scalar() or 0
    if total == 0:
        return 0, "No documents created yet"
    approved = db.query(sqlfunc.count(models.Document.id)).filter(
        models.Document.status.in_([models.DocumentStatus.APPROVED, models.DocumentStatus.PUBLISHED])
    ).scalar() or 0
    pct = int(approved / total * 100)
    return pct, f"{approved} of {total} documents approved/published"

def _calc_training(db: Session) -> tuple[int, str]:
    """Training: % of training records completed."""
    total = db.query(sqlfunc.count(models.TrainingRecord.id)).scalar() or 0
    if total == 0:
        return 0, "No training records"
    completed = db.query(sqlfunc.count(models.TrainingRecord.id)).filter(
        models.TrainingRecord.status == "Completed"
    ).scalar() or 0
    pct = int(completed / total * 100)
    return pct, f"{completed} of {total} training records completed"

def _calc_evidence(db: Session) -> tuple[int, str]:
    """Evidence Collection: % of applicable controls with at least 1 evidence item."""
    total = 93  # all controls
    with_evidence = db.query(sqlfunc.count(sqlfunc.distinct(models.Evidence.control_id))).scalar() or 0
    pct = int(with_evidence / total * 100)
    return pct, f"{with_evidence} of {total} controls have evidence"

def _calc_audits(db: Session) -> tuple[int, str]:
    """Internal Audit: 100% if at least one COMPLETED internal audit exists."""
    completed = db.query(sqlfunc.count(models.Audit.id)).filter(
        models.Audit.audit_type == models.AuditType.INTERNAL,
        models.Audit.status.in_([models.AuditStatus.COMPLETED, models.AuditStatus.CLOSED])
    ).scalar() or 0
    total = db.query(sqlfunc.count(models.Audit.id)).filter(
        models.Audit.audit_type == models.AuditType.INTERNAL
    ).scalar() or 0
    if total == 0:
        return 0, "No internal audits planned"
    pct = 100 if completed > 0 else 50  # 50% if planned but not completed
    return pct, f"{completed} of {total} internal audits completed"

def _calc_management_reviews(db: Session) -> tuple[int, str]:
    """Management Review: 100% if at least one COMPLETED review exists."""
    completed = db.query(sqlfunc.count(models.ManagementReview.id)).filter(
        models.ManagementReview.status == models.ReviewStatus.COMPLETED
    ).scalar() or 0
    total = db.query(sqlfunc.count(models.ManagementReview.id)).scalar() or 0
    if total == 0:
        return 0, "No management reviews created"
    pct = 100 if completed > 0 else 30
    return pct, f"{completed} of {total} reviews completed"

def _calc_non_conformities(db: Session) -> tuple[int, str]:
    """Corrective Actions: % of NCs that are VERIFIED or CLOSED."""
    total = db.query(sqlfunc.count(models.NonConformity.id)).scalar() or 0
    if total == 0:
        return 100, "No non-conformities — all clear"
    closed = db.query(sqlfunc.count(models.NonConformity.id)).filter(
        models.NonConformity.status.in_([models.NCStatus.VERIFIED, models.NCStatus.CLOSED])
    ).scalar() or 0
    pct = int(closed / total * 100)
    return pct, f"{closed} of {total} NCs resolved"


AUTO_CALCULATORS = {
    "assets": _calc_assets,
    "risks": _calc_risks,
    "risk_treatment": _calc_risk_treatment,
    "soa": _calc_soa,
    "controls": _calc_controls,
    "documents": _calc_documents,
    "training": _calc_training,
    "evidence": _calc_evidence,
    "audits": _calc_audits,
    "management_reviews": _calc_management_reviews,
    "non_conformities": _calc_non_conformities,
}


def _enrich_milestone(m: models.ComplianceMilestone, db: Session) -> dict:
    """Convert DB model to dict with computed auto_progress and auto_detail."""
    data = {
        "id": m.id,
        "phase_order": m.phase_order,
        "title": m.title,
        "description": m.description,
        "status": m.status,
        "target_date": m.target_date,
        "completed_date": m.completed_date,
        "notes": m.notes,
        "auto_source": m.auto_source,
        "auto_progress": None,
        "auto_detail": None,
        "created_at": m.created_at,
        "updated_at": m.updated_at,
    }
    if m.auto_source and m.auto_source in AUTO_CALCULATORS:
        pct, detail = AUTO_CALCULATORS[m.auto_source](db)
        data["auto_progress"] = pct
        data["auto_detail"] = detail
    return data


# ── Endpoints ────────────────────────────────────────────────────────

@router.get("/", response_model=schemas.TimelineSummary)
async def get_timeline(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Return all milestones with auto-progress, ordered by phase_order."""
    milestones = db.query(models.ComplianceMilestone).order_by(
        models.ComplianceMilestone.phase_order
    ).all()

    enriched = [_enrich_milestone(m, db) for m in milestones]

    # Calculate overall progress: completed milestones = 100%, in_progress weighted by auto_progress
    total = len(enriched)
    if total == 0:
        return {"milestones": [], "overall_progress": 0, "completed_count": 0, "total_count": 0}

    completed_count = sum(1 for m in enriched if m["status"] == models.MilestoneStatus.COMPLETED)
    score_sum = 0
    for m in enriched:
        if m["status"] == models.MilestoneStatus.COMPLETED:
            score_sum += 100
        elif m["status"] == models.MilestoneStatus.SKIPPED:
            score_sum += 100  # skipped counts as done
        elif m["status"] == models.MilestoneStatus.IN_PROGRESS:
            score_sum += m["auto_progress"] or 50  # default 50% for manual milestones
        # NOT_STARTED = 0

    overall = int(score_sum / total)

    return {
        "milestones": enriched,
        "overall_progress": overall,
        "completed_count": completed_count,
        "total_count": total,
    }


@router.put("/{milestone_id}", response_model=schemas.ComplianceMilestone)
async def update_milestone(
    milestone_id: int,
    update: schemas.ComplianceMilestoneUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Update a milestone (target date, status, notes, etc.)."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    milestone = db.query(models.ComplianceMilestone).filter(
        models.ComplianceMilestone.id == milestone_id
    ).first()
    if not milestone:
        raise HTTPException(status_code=404, detail="Milestone not found")

    update_data = update.model_dump(exclude_unset=True)

    # Auto-set completed_date when status changes to COMPLETED
    if "status" in update_data:
        if update_data["status"] == models.MilestoneStatus.COMPLETED and not milestone.completed_date:
            from datetime import datetime, timezone
            update_data.setdefault("completed_date", datetime.now(timezone.utc))
        elif update_data["status"] != models.MilestoneStatus.COMPLETED:
            update_data["completed_date"] = None

    for key, value in update_data.items():
        setattr(milestone, key, value)

    db.commit()
    db.refresh(milestone)

    log_activity(
        db,
        action="updated",
        entity_type="milestone",
        entity_id=str(milestone.id),
        entity_title=milestone.title,
        user_email=current_user.email,
        details=f"Status: {milestone.status.value}",
    )

    return _enrich_milestone(milestone, db)
