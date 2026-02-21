from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from typing import List
from datetime import datetime, timedelta, timezone

from database import get_db
import models, schemas, dependencies
from routers.activity import log_activity

router = APIRouter(tags=["Management Reviews"])


def _build_input_snapshot(db: Session) -> dict:
    """Auto-populate ISMS input data snapshot from current system state.

    Mirrors the queries in dashboard.py so the review captures a
    point-in-time picture of organisational posture.
    """
    now = datetime.now(timezone.utc)

    # ── Risk summary ──────────────────────────────────────────────────
    total_risks = db.query(models.Risk).count()
    high_risks = db.query(models.Risk).filter(models.Risk.risk_level >= 15).count()
    critical_risks = db.query(models.Risk).filter(models.Risk.risk_level >= 20).count()
    risk_summary = {
        "total": total_risks,
        "high": high_risks,
        "critical": critical_risks,
    }

    # ── Audit summary ─────────────────────────────────────────────────
    total_audits = db.query(models.Audit).count()
    completed_audits = db.query(models.Audit).filter(
        models.Audit.status.in_([models.AuditStatus.COMPLETED, models.AuditStatus.CLOSED])
    ).count()
    open_findings = db.query(models.AuditFinding).filter(
        models.AuditFinding.status == models.FindingStatus.OPEN
    ).count()
    audit_summary = {
        "total_audits": total_audits,
        "completed_audits": completed_audits,
        "open_findings": open_findings,
    }

    # ── Non-conformity summary ────────────────────────────────────────
    total_ncs = db.query(models.NonConformity).count()
    open_ncs = db.query(models.NonConformity).filter(
        models.NonConformity.status.notin_([models.NCStatus.CLOSED, models.NCStatus.VERIFIED])
    ).count()
    major_ncs = db.query(models.NonConformity).filter(
        models.NonConformity.severity == models.NCSeverity.MAJOR
    ).count()
    nc_summary = {
        "total": total_ncs,
        "open": open_ncs,
        "major": major_ncs,
    }

    # ── Controls summary ──────────────────────────────────────────────
    total_controls = db.query(models.Control).count()
    implemented = db.query(models.Control).filter(
        models.Control.status == models.ControlStatus.IMPLEMENTED
    ).count()
    in_progress = db.query(models.Control).filter(
        models.Control.status == models.ControlStatus.IN_PROGRESS
    ).count()
    not_started = db.query(models.Control).filter(
        models.Control.status == models.ControlStatus.NOT_STARTED
    ).count()
    controls_summary = {
        "total": total_controls,
        "implemented": implemented,
        "in_progress": in_progress,
        "not_started": not_started,
    }

    # ── Evidence summary ──────────────────────────────────────────────
    total_evidence = db.query(models.Evidence).count()
    expired_evidence = db.query(models.Evidence).filter(
        models.Evidence.valid_until != None,
        models.Evidence.valid_until < now,
    ).count()
    controls_with_evidence = db.query(
        func.count(func.distinct(models.Evidence.control_id))
    ).scalar() or 0
    evidence_summary = {
        "total": total_evidence,
        "expired": expired_evidence,
        "controls_covered": controls_with_evidence,
    }

    # ── Training completion ───────────────────────────────────────────
    total_people = db.query(models.Person).count()
    training_completion = 0.0
    if total_people > 0:
        total_required = total_people
        completed_training = db.query(models.TrainingRecord).filter(
            models.TrainingRecord.status == "Completed"
        ).count()
        training_completion = round((completed_training / total_required) * 100, 1) if total_required > 0 else 0.0

    # ── Documents summary ─────────────────────────────────────────────
    total_documents = db.query(models.Document).count()
    approved_documents = db.query(models.Document).filter(
        models.Document.status == models.DocumentStatus.APPROVED
    ).count()
    documents_summary = {
        "total": total_documents,
        "approved": approved_documents,
    }

    # ── Audit readiness score (simplified) ────────────────────────────
    dim1 = (implemented / total_controls * 100) if total_controls > 0 else 0.0

    controls_with_valid_evidence = db.query(
        func.count(func.distinct(models.Evidence.control_id))
    ).filter(
        (models.Evidence.valid_until == None) | (models.Evidence.valid_until >= now)
    ).scalar() or 0
    dim2 = (controls_with_valid_evidence / total_controls * 100) if total_controls > 0 else 0.0

    dim3 = (approved_documents / total_documents * 100) if total_documents > 0 else 0.0
    dim4 = training_completion

    soa_entries = db.query(models.SoAEntry).all()
    soa_excluded = sum(1 for e in soa_entries if not e.is_applicable)
    soa_applicable = total_controls - soa_excluded
    soa_implemented = sum(
        1 for e in soa_entries
        if e.is_applicable and e.implementation_details and len(e.implementation_details.strip()) > 10
    )
    dim5 = (soa_implemented / soa_applicable * 100) if soa_applicable > 0 else 0.0

    audit_readiness_score = round(
        dim1 * 0.30 + dim2 * 0.25 + dim3 * 0.20 + dim4 * 0.15 + dim5 * 0.10, 1
    )

    return {
        "captured_at": now.isoformat(),
        "risk_summary": risk_summary,
        "audit_summary": audit_summary,
        "nc_summary": nc_summary,
        "controls_summary": controls_summary,
        "evidence_summary": evidence_summary,
        "training_completion": training_completion,
        "documents_summary": documents_summary,
        "audit_readiness_score": audit_readiness_score,
    }


# ── CRUD ──────────────────────────────────────────────────────────────


@router.get("", response_model=List[schemas.ManagementReview])
async def list_management_reviews(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Return all management reviews, newest first."""
    return (
        db.query(models.ManagementReview)
        .order_by(models.ManagementReview.created_at.desc())
        .all()
    )


@router.post("", response_model=schemas.ManagementReview, status_code=201)
async def create_management_review(
    payload: schemas.ManagementReviewCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Create a new management review with auto-populated input snapshot."""
    snapshot = _build_input_snapshot(db)

    review = models.ManagementReview(
        **payload.model_dump(exclude_unset=True),
        input_snapshot=snapshot,
    )
    db.add(review)
    db.commit()
    db.refresh(review)

    log_activity(
        db,
        action="created",
        entity_type="management_review",
        entity_id=review.id,
        entity_title=review.title,
        user_email=current_user.email,
    )

    return review


@router.get("/{review_id}", response_model=schemas.ManagementReview)
async def get_management_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    review = db.query(models.ManagementReview).filter(models.ManagementReview.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Management review not found")
    return review


@router.put("/{review_id}", response_model=schemas.ManagementReview)
async def update_management_review(
    review_id: int,
    payload: schemas.ManagementReviewUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    review = db.query(models.ManagementReview).filter(models.ManagementReview.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Management review not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(review, field, value)

    db.commit()
    db.refresh(review)

    log_activity(
        db,
        action="updated",
        entity_type="management_review",
        entity_id=review.id,
        entity_title=review.title,
        user_email=current_user.email,
    )

    return review


@router.delete("/{review_id}", status_code=204)
async def delete_management_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    review = db.query(models.ManagementReview).filter(models.ManagementReview.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Management review not found")

    title = review.title
    db.delete(review)
    db.commit()

    log_activity(
        db,
        action="deleted",
        entity_type="management_review",
        entity_id=review_id,
        entity_title=title,
        user_email=current_user.email,
    )


@router.post("/{review_id}/refresh-snapshot", response_model=schemas.ManagementReview)
async def refresh_input_snapshot(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Re-capture the input snapshot with current system data.

    Only allowed while the review is still in DRAFT status.
    """
    review = db.query(models.ManagementReview).filter(models.ManagementReview.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Management review not found")
    if review.status != models.ReviewStatus.DRAFT:
        raise HTTPException(status_code=400, detail="Cannot refresh snapshot of a completed review")

    review.input_snapshot = _build_input_snapshot(db)
    db.commit()
    db.refresh(review)

    log_activity(
        db,
        action="updated",
        entity_type="management_review",
        entity_id=review.id,
        entity_title=review.title,
        user_email=current_user.email,
        details="Input snapshot refreshed",
    )

    return review
