"""Gap Analysis — per-domain maturity assessment with auto-calculated scores."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func as sqlfunc
from typing import List
from datetime import datetime

from database import get_db
import models, schemas, dependencies
from routers.activity import log_activity

router = APIRouter(tags=["Gap Assessment"])

DOMAINS = ["Organizational", "People", "Physical", "Technological"]

# ── Maturity scoring helpers ─────────────────────────────────────────

# Maps ControlStatus -> maturity value (0-5 scale)
_STATUS_MATURITY = {
    models.ControlStatus.NOT_STARTED: 0.0,
    models.ControlStatus.PLANNED: 1.0,
    models.ControlStatus.IN_PROGRESS: 2.0,
    models.ControlStatus.IMPLEMENTED: 3.0,
    models.ControlStatus.TESTED: 4.0,
    models.ControlStatus.VERIFIED: 5.0,
}


def _calculate_domain_auto_scores(db: Session) -> dict[str, float]:
    """Calculate auto-maturity score per domain from real data.

    Scoring formula per domain (0.0 - 5.0):
      - 50% = average control implementation maturity
      - 30% = evidence coverage ratio * 5
      - 20% = SoA completion ratio * 5

    Each dimension is scaled to 0-5, then combined with weights.
    """
    results: dict[str, float] = {}

    for domain in DOMAINS:
        controls = (
            db.query(models.Control)
            .filter(models.Control.domain == domain)
            .all()
        )
        if not controls:
            results[domain] = 0.0
            continue

        control_ids = [c.id for c in controls]
        total = len(controls)

        # 1) Average control maturity (0-5)
        maturity_sum = sum(_STATUS_MATURITY.get(c.status, 0.0) for c in controls)
        avg_maturity = maturity_sum / total

        # 2) Evidence coverage: % of controls that have >= 1 evidence item
        evidence_counts = (
            db.query(models.Evidence.control_id, sqlfunc.count(models.Evidence.id))
            .filter(models.Evidence.control_id.in_(control_ids))
            .group_by(models.Evidence.control_id)
            .all()
        )
        controls_with_evidence = len(evidence_counts)
        evidence_ratio = controls_with_evidence / total  # 0.0 - 1.0

        # 3) SoA completion: % of controls with SoA entry that has implementation_details
        soa_entries = (
            db.query(models.SoAEntry)
            .filter(models.SoAEntry.control_id.in_(control_ids))
            .all()
        )
        soa_completed = sum(
            1 for s in soa_entries
            if s.is_applicable and s.implementation_details
            and len((s.implementation_details or "").strip()) > 10
        )
        soa_ratio = soa_completed / total  # 0.0 - 1.0

        # Weighted score (0-5)
        score = (avg_maturity * 0.50) + (evidence_ratio * 5.0 * 0.30) + (soa_ratio * 5.0 * 0.20)
        results[domain] = round(score, 2)

    return results


def _compute_overall(domain_scores: dict, key: str) -> int:
    """Compute overall score (0-100) as weighted average of domain scores.

    Weights proportional to number of controls per domain:
    Organizational=37, People=8, Physical=14, Technological=34 (total=93)
    """
    weights = {
        "Organizational": 37,
        "People": 8,
        "Physical": 14,
        "Technological": 34,
    }
    total_weight = sum(weights.values())
    weighted_sum = 0.0

    for domain in DOMAINS:
        ds = domain_scores.get(domain, {})
        val = 0.0
        if isinstance(ds, dict):
            val = ds.get(key, 0.0)
        elif hasattr(ds, key):
            val = getattr(ds, key, 0.0)
        weighted_sum += val * weights.get(domain, 0)

    # Convert 0-5 scale to 0-100
    avg = weighted_sum / total_weight if total_weight else 0
    return round(avg * 20)  # * 20 = / 5 * 100


# ── Endpoints ────────────────────────────────────────────────────────

@router.get("/current-maturity", response_model=schemas.CurrentMaturity)
def get_current_maturity(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Live-calculated maturity from real database data (no saved assessment)."""
    auto_scores = _calculate_domain_auto_scores(db)

    domain_scores: dict[str, schemas.DomainScore] = {}
    for domain in DOMAINS:
        domain_scores[domain] = schemas.DomainScore(
            self_score=0.0,
            auto_score=auto_scores[domain],
            target_score=3.0,
        )

    overall_auto = _compute_overall(
        {d: {"auto_score": s} for d, s in auto_scores.items()},
        "auto_score",
    )

    return schemas.CurrentMaturity(
        domain_scores=domain_scores,
        overall_auto=overall_auto,
    )


@router.post("/", response_model=schemas.GapAssessment)
def create_gap_assessment(
    payload: schemas.GapAssessmentCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    auto_scores = _calculate_domain_auto_scores(db)

    # Build domain_scores: merge user-provided self_score/target with auto_score
    domain_scores: dict[str, dict] = {}
    for domain in DOMAINS:
        user_ds = None
        if payload.domain_scores and domain in payload.domain_scores:
            user_ds = payload.domain_scores[domain]

        domain_scores[domain] = {
            "self_score": user_ds.self_score if user_ds else 0.0,
            "auto_score": auto_scores[domain],
            "target_score": user_ds.target_score if user_ds else 3.0,
            "notes": user_ds.notes if user_ds else None,
        }

    overall_self = _compute_overall(domain_scores, "self_score")
    overall_auto = _compute_overall(domain_scores, "auto_score")
    overall_target = _compute_overall(domain_scores, "target_score")

    db_assessment = models.GapAssessment(
        title=payload.title,
        assessed_by=current_user.email,
        status=models.AssessmentStatus.DRAFT,
        domain_scores=domain_scores,
        overall_self=overall_self,
        overall_auto=overall_auto,
        overall_target=overall_target,
    )
    db.add(db_assessment)
    db.commit()
    db.refresh(db_assessment)

    log_activity(
        db,
        action="created",
        entity_type="gap_assessment",
        entity_id=str(db_assessment.id),
        entity_title=db_assessment.title,
        user_email=current_user.email,
    )

    return db_assessment


@router.get("/", response_model=List[schemas.GapAssessment])
def list_gap_assessments(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    return (
        db.query(models.GapAssessment)
        .order_by(models.GapAssessment.created_at.desc())
        .all()
    )


@router.get("/{assessment_id}", response_model=schemas.GapAssessment)
def get_gap_assessment(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    assessment = db.query(models.GapAssessment).filter(
        models.GapAssessment.id == assessment_id
    ).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")
    return assessment


@router.put("/{assessment_id}", response_model=schemas.GapAssessment)
def update_gap_assessment(
    assessment_id: int,
    payload: schemas.GapAssessmentUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    assessment = db.query(models.GapAssessment).filter(
        models.GapAssessment.id == assessment_id
    ).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    if payload.title is not None:
        assessment.title = payload.title
    if payload.status is not None:
        assessment.status = payload.status

    if payload.domain_scores is not None:
        # Recalculate auto_scores from live data
        auto_scores = _calculate_domain_auto_scores(db)
        domain_scores: dict[str, dict] = {}
        for domain in DOMAINS:
            user_ds = payload.domain_scores.get(domain)
            domain_scores[domain] = {
                "self_score": user_ds.self_score if user_ds else 0.0,
                "auto_score": auto_scores[domain],
                "target_score": user_ds.target_score if user_ds else 3.0,
                "notes": user_ds.notes if user_ds else None,
            }
        assessment.domain_scores = domain_scores
        assessment.overall_self = _compute_overall(domain_scores, "self_score")
        assessment.overall_auto = _compute_overall(domain_scores, "auto_score")
        assessment.overall_target = _compute_overall(domain_scores, "target_score")

    db.commit()
    db.refresh(assessment)

    log_activity(
        db,
        action="updated",
        entity_type="gap_assessment",
        entity_id=str(assessment.id),
        entity_title=assessment.title,
        user_email=current_user.email,
    )

    return assessment


@router.delete("/{assessment_id}")
def delete_gap_assessment(
    assessment_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")

    assessment = db.query(models.GapAssessment).filter(
        models.GapAssessment.id == assessment_id
    ).first()
    if not assessment:
        raise HTTPException(status_code=404, detail="Assessment not found")

    title = assessment.title
    db.delete(assessment)
    db.commit()

    log_activity(
        db,
        action="deleted",
        entity_type="gap_assessment",
        entity_id=str(assessment_id),
        entity_title=title,
        user_email=current_user.email,
    )

    return {"message": "Assessment deleted successfully"}
