"""Notifications endpoint — calculates alerts on-the-fly from existing data.

No DB table needed: every call queries NCs, evidence, documents, findings,
training records, management reviews, and risks to build a live notification list.
"""

from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from dependencies import get_current_user
import models

router = APIRouter(tags=["notifications"])

SOON_DAYS = 30  # "upcoming" threshold


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _build_notifications(db: Session) -> dict:
    now = _now()
    soon = now + timedelta(days=SOON_DAYS)
    items: list[dict] = []

    # ── 1. Overdue Non-Conformities ──────────────────────────────────
    overdue_ncs = (
        db.query(models.NonConformity)
        .filter(
            models.NonConformity.due_date < now,
            models.NonConformity.status.notin_(
                [models.NCStatus.CLOSED, models.NCStatus.VERIFIED]
            ),
        )
        .all()
    )
    for nc in overdue_ncs:
        severity = "critical" if nc.severity == models.NCSeverity.MAJOR else "warning"
        items.append(
            {
                "id": f"nc-overdue-{nc.id}",
                "type": "overdue_nc",
                "severity": severity,
                "title": f"Overdue NC: {nc.nc_number}",
                "message": f"{nc.title} — due {nc.due_date.strftime('%Y-%m-%d')}",
                "entity_type": "non_conformity",
                "entity_id": str(nc.id),
                "due_date": nc.due_date.isoformat(),
            }
        )

    # ── 2. Expired / Expiring Evidence ───────────────────────────────
    evidence_with_expiry = (
        db.query(models.Evidence)
        .filter(models.Evidence.valid_until.isnot(None))
        .all()
    )
    for ev in evidence_with_expiry:
        if ev.valid_until < now:
            items.append(
                {
                    "id": f"evidence-expired-{ev.id}",
                    "type": "expired_evidence",
                    "severity": "warning",
                    "title": "Expired Evidence",
                    "message": f"{ev.title} expired {ev.valid_until.strftime('%Y-%m-%d')}",
                    "entity_type": "evidence",
                    "entity_id": str(ev.id),
                    "due_date": ev.valid_until.isoformat(),
                }
            )
        elif ev.valid_until < soon:
            items.append(
                {
                    "id": f"evidence-expiring-{ev.id}",
                    "type": "expiring_evidence",
                    "severity": "info",
                    "title": "Evidence Expiring Soon",
                    "message": f"{ev.title} expires {ev.valid_until.strftime('%Y-%m-%d')}",
                    "entity_type": "evidence",
                    "entity_id": str(ev.id),
                    "due_date": ev.valid_until.isoformat(),
                }
            )

    # ── 3. Documents review due / upcoming ───────────────────────────
    docs_with_review = (
        db.query(models.Document)
        .filter(models.Document.next_review_date.isnot(None))
        .all()
    )
    for doc in docs_with_review:
        if doc.next_review_date < now:
            items.append(
                {
                    "id": f"doc-review-overdue-{doc.id}",
                    "type": "document_review_overdue",
                    "severity": "warning",
                    "title": "Document Review Overdue",
                    "message": f"{doc.code} — {doc.title} review was due {doc.next_review_date.strftime('%Y-%m-%d')}",
                    "entity_type": "document",
                    "entity_id": str(doc.id),
                    "due_date": doc.next_review_date.isoformat(),
                }
            )
        elif doc.next_review_date < soon:
            items.append(
                {
                    "id": f"doc-review-upcoming-{doc.id}",
                    "type": "document_review_upcoming",
                    "severity": "info",
                    "title": "Document Review Upcoming",
                    "message": f"{doc.code} — {doc.title} review due {doc.next_review_date.strftime('%Y-%m-%d')}",
                    "entity_type": "document",
                    "entity_id": str(doc.id),
                    "due_date": doc.next_review_date.isoformat(),
                }
            )

    # ── 4. Overdue Audit Findings ────────────────────────────────────
    overdue_findings = (
        db.query(models.AuditFinding)
        .filter(
            models.AuditFinding.due_date < now,
            models.AuditFinding.status != models.FindingStatus.CLOSED,
        )
        .all()
    )
    for f in overdue_findings:
        items.append(
            {
                "id": f"finding-overdue-{f.id}",
                "type": "overdue_finding",
                "severity": "warning",
                "title": "Overdue Audit Finding",
                "message": f"{f.title} — due {f.due_date.strftime('%Y-%m-%d')}",
                "entity_type": "finding",
                "entity_id": str(f.id),
                "due_date": f.due_date.isoformat(),
            }
        )

    # ── 5. Overdue Training ──────────────────────────────────────────
    overdue_training = (
        db.query(models.TrainingRecord)
        .filter(models.TrainingRecord.status == "Overdue")
        .all()
    )
    for tr in overdue_training:
        person = db.query(models.Person).get(tr.person_id)
        person_name = person.full_name if person else f"Person #{tr.person_id}"
        items.append(
            {
                "id": f"training-overdue-{tr.id}",
                "type": "overdue_training",
                "severity": "info",
                "title": "Overdue Training",
                "message": f"{person_name} — {tr.campaign_name}",
                "entity_type": "person",
                "entity_id": str(tr.person_id),
                "due_date": tr.due_date.isoformat() if tr.due_date else None,
            }
        )

    # ── 6. Management Review upcoming ────────────────────────────────
    upcoming_reviews = (
        db.query(models.ManagementReview)
        .filter(
            models.ManagementReview.next_review_date.isnot(None),
            models.ManagementReview.next_review_date < soon,
            models.ManagementReview.status != models.ReviewStatus.COMPLETED,
        )
        .all()
    )
    for mr in upcoming_reviews:
        is_overdue = mr.next_review_date < now
        items.append(
            {
                "id": f"review-upcoming-{mr.id}",
                "type": "management_review_overdue" if is_overdue else "management_review_upcoming",
                "severity": "warning" if is_overdue else "info",
                "title": "Management Review Overdue" if is_overdue else "Management Review Upcoming",
                "message": f"{mr.title} — {'was due' if is_overdue else 'due'} {mr.next_review_date.strftime('%Y-%m-%d')}",
                "entity_type": "management_review",
                "entity_id": str(mr.id),
                "due_date": mr.next_review_date.isoformat(),
            }
        )

    # ── 7. Risk review overdue / upcoming ────────────────────────────
    risks_with_review = (
        db.query(models.Risk)
        .filter(models.Risk.next_review_date.isnot(None))
        .all()
    )
    for risk in risks_with_review:
        if risk.next_review_date < now:
            # Overdue: warning for HIGH/CRITICAL (score >= 15), info otherwise
            score = risk.risk_level or 0
            severity = "warning" if score >= 15 else "info"
            items.append(
                {
                    "id": f"risk-review-overdue-{risk.id}",
                    "type": "risk_review_overdue",
                    "severity": severity,
                    "title": "Risk Review Overdue",
                    "message": f"{risk.risk_id} — {risk.title} review was due {risk.next_review_date.strftime('%Y-%m-%d')}",
                    "entity_type": "risk",
                    "entity_id": str(risk.id),
                    "due_date": risk.next_review_date.isoformat(),
                }
            )
        elif risk.next_review_date < soon:
            items.append(
                {
                    "id": f"risk-review-upcoming-{risk.id}",
                    "type": "risk_review_upcoming",
                    "severity": "info",
                    "title": "Risk Review Upcoming",
                    "message": f"{risk.risk_id} — {risk.title} review due {risk.next_review_date.strftime('%Y-%m-%d')}",
                    "entity_type": "risk",
                    "entity_id": str(risk.id),
                    "due_date": risk.next_review_date.isoformat(),
                }
            )

    # ── Sort: critical first, then warning, then info ────────────────
    severity_order = {"critical": 0, "warning": 1, "info": 2}
    items.sort(key=lambda x: (severity_order.get(x["severity"], 9), x.get("due_date") or ""))

    counts = {"critical": 0, "warning": 0, "info": 0}
    for item in items:
        counts[item["severity"]] = counts.get(item["severity"], 0) + 1

    return {
        "total": len(items),
        "critical": counts["critical"],
        "warning": counts["warning"],
        "info": counts["info"],
        "items": items,
    }


@router.get("")
def get_notifications(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Return live-calculated notifications based on system state."""
    return _build_notifications(db)
