from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
import models, schemas, dependencies
from sqlalchemy import func, and_
from datetime import datetime, timedelta, timezone

router = APIRouter(tags=["Dashboard"])

@router.get("/stats", response_model=schemas.DashboardStats)
async def get_dashboard_stats(
    current_user: models.User = Depends(dependencies.get_current_user),
    db: Session = Depends(get_db)
):
    # Controls
    total_controls = db.query(models.Control).count()
    implemented = db.query(models.Control).filter(models.Control.status == models.ControlStatus.IMPLEMENTED).count()
    in_progress = db.query(models.Control).filter(models.Control.status == models.ControlStatus.IN_PROGRESS).count()
    not_started = db.query(models.Control).filter(models.Control.status == models.ControlStatus.NOT_STARTED).count()
    
    # Risks - Use pre-calculated risk_level for better performance/reliability
    total_risks = db.query(models.Risk).count()
    high_risks = db.query(models.Risk).filter(models.Risk.risk_level >= 15).count()
    critical_risks = db.query(models.Risk).filter(models.Risk.risk_level >= 20).count()
    
    # Assets & People
    total_assets = db.query(models.Asset).count()
    total_people = db.query(models.Person).count()
    
    # Training Completion Logic (multi-campaign support)
    training_completion = 0.0
    if total_people > 0:
        total_records = db.query(models.TrainingRecord).count()
        completed = db.query(models.TrainingRecord).filter(models.TrainingRecord.status == "Completed").count()
        training_completion = round((completed / total_records) * 100, 1) if total_records > 0 else 0.0
        
    # Vendors
    total_vendors = db.query(models.Vendor).count()
    critical_vendors = db.query(models.Vendor).filter(models.Vendor.criticality == "Critical").count()

    # Documents
    total_documents = db.query(models.Document).count()
    approved_documents = db.query(models.Document).filter(models.Document.status == models.DocumentStatus.APPROVED).count()

    # SoA
    soa_entries = db.query(models.SoAEntry).all()
    soa_excluded = sum(1 for e in soa_entries if not e.is_applicable)
    soa_applicable_count = total_controls - soa_excluded
    
    # Robust check for implementation details
    soa_implemented_count = 0
    for e in soa_entries:
        if e.is_applicable and e.implementation_details:
            details = e.implementation_details.strip()
            if len(details) > 10:
                soa_implemented_count += 1

    iso27001_coverage = 0.0
    if total_controls > 0:
        iso27001_coverage = (implemented / total_controls) * 100

    # ── Audit Readiness Score ─────────────────────────────────────────
    # Evidence coverage: count controls that have at least 1 evidence record
    controls_with_evidence = db.query(
        func.count(func.distinct(models.Evidence.control_id))
    ).scalar() or 0

    # Evidence expiry counts (for dashboard stats)
    now = datetime.now(timezone.utc)
    expiry_threshold = now + timedelta(days=30)

    total_evidence = db.query(models.Evidence).count()
    expired_evidence = db.query(models.Evidence).filter(
        models.Evidence.valid_until != None,
        models.Evidence.valid_until < now
    ).count()
    expiring_evidence = db.query(models.Evidence).filter(
        models.Evidence.valid_until != None,
        models.Evidence.valid_until >= now,
        models.Evidence.valid_until <= expiry_threshold
    ).count()

    # Controls with ONLY valid (non-expired) evidence
    controls_with_valid_evidence = db.query(
        func.count(func.distinct(models.Evidence.control_id))
    ).filter(
        (models.Evidence.valid_until == None) | (models.Evidence.valid_until >= now)
    ).scalar() or 0

    # Dimension 1: Controls Implemented (weight 30%)
    dim1_score = (implemented / total_controls * 100) if total_controls > 0 else 0.0
    dim1 = schemas.ReadinessBreakdown(
        label="Controls Implemented",
        score=round(dim1_score, 1),
        weight=0.30,
        detail=f"{implemented} of {total_controls} controls"
    )

    # Dimension 2: Evidence Coverage (weight 25%) — penalizes expired evidence
    dim2_score = (controls_with_valid_evidence / total_controls * 100) if total_controls > 0 else 0.0
    dim2_detail = f"{controls_with_valid_evidence} of {total_controls} controls have valid evidence"
    if expired_evidence > 0:
        dim2_detail += f" ({expired_evidence} expired)"
    dim2 = schemas.ReadinessBreakdown(
        label="Evidence Coverage",
        score=round(dim2_score, 1),
        weight=0.25,
        detail=dim2_detail
    )

    # Dimension 3: Documents Approved (weight 20%)
    dim3_score = (approved_documents / total_documents * 100) if total_documents > 0 else 0.0
    dim3 = schemas.ReadinessBreakdown(
        label="Documents Approved",
        score=round(dim3_score, 1),
        weight=0.20,
        detail=f"{approved_documents} of {total_documents} documents"
    )

    # Dimension 4: Training Completed (weight 15%)
    dim4 = schemas.ReadinessBreakdown(
        label="Training Completed",
        score=round(training_completion, 1),
        weight=0.15,
        detail=f"{training_completion}% completion rate"
    )

    # Dimension 5: SoA Completed (weight 10%)
    dim5_score = (soa_implemented_count / soa_applicable_count * 100) if soa_applicable_count > 0 else 0.0
    dim5 = schemas.ReadinessBreakdown(
        label="SoA Completed",
        score=round(dim5_score, 1),
        weight=0.10,
        detail=f"{soa_implemented_count} of {soa_applicable_count} applicable controls"
    )

    breakdown = [dim1, dim2, dim3, dim4, dim5]
    audit_readiness_score = round(
        sum(d.score * d.weight for d in breakdown), 1
    )

    # ── Incident Stats ────────────────────────────────────────────────
    total_incidents = db.query(models.Incident).count()
    open_incidents = db.query(models.Incident).filter(
        models.Incident.status.in_([
            models.IncidentStatus.REPORTED,
            models.IncidentStatus.INVESTIGATING,
            models.IncidentStatus.CONTAINED,
        ])
    ).count()
    critical_incidents = db.query(models.Incident).filter(
        models.Incident.severity.in_([
            models.IncidentSeverity.CRITICAL,
            models.IncidentSeverity.HIGH,
        ])
    ).count()

    # ── BCP Stats ─────────────────────────────────────────────────────
    total_bcp_scenarios = db.query(models.BCPScenario).count()
    tested_bcp_scenarios = db.query(models.BCPScenario).filter(
        models.BCPScenario.status == models.BCPStatus.TESTED
    ).count()
    overdue_bcp_tests = db.query(models.BCPScenario).filter(
        models.BCPScenario.next_test_date != None,
        models.BCPScenario.next_test_date < now
    ).count()

    return schemas.DashboardStats(
        iso27001_coverage=round(iso27001_coverage, 1),
        total_controls=total_controls,
        implemented=implemented,
        in_progress=in_progress,
        not_started=not_started,
        total_risks=total_risks,
        high_risks=high_risks,
        critical_risks=critical_risks,
        total_assets=total_assets,
        total_people=total_people,
        training_completion=training_completion,
        total_vendors=total_vendors,
        critical_vendors=critical_vendors,
        total_documents=total_documents,
        approved_documents=approved_documents,
        soa_applicable_count=soa_applicable_count,
        soa_implemented_count=soa_implemented_count,
        last_sync=datetime.now(timezone.utc),
        audit_readiness_score=audit_readiness_score,
        readiness_breakdown=breakdown,
        total_evidence=total_evidence,
        expired_evidence=expired_evidence,
        expiring_evidence=expiring_evidence,
        total_incidents=total_incidents,
        open_incidents=open_incidents,
        critical_incidents=critical_incidents,
        total_bcp_scenarios=total_bcp_scenarios,
        tested_bcp_scenarios=tested_bcp_scenarios,
        overdue_bcp_tests=overdue_bcp_tests,
    )
