"""PDF report generation for ISO 27001 compliance reports.

Uses fpdf2 for lightweight PDF creation with no system dependencies.
All endpoints return streaming PDF responses.

Reports:
  - SoA (Statement of Applicability)
  - Risk Register
  - Audit Findings (per-audit)
  - Executive Summary (ISMS posture overview)
  - Asset Register
  - Non-Conformity Register
  - Incident Register
  - BCP Scenarios
  - Training Compliance
  - Vendor Register
  - Document Register
"""

from datetime import datetime, timezone
from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import text, func

from database import get_db
from dependencies import get_current_user
import models

router = APIRouter(tags=["reports"])


# ── Helpers ──────────────────────────────────────────────────────────────

def _pdf():
    """Create a pre-configured FPDF instance with standard header styling."""
    from fpdf import FPDF

    class ReportPDF(FPDF):
        title_text = ""
        subtitle_text = ""

        def header(self):
            self.set_font("Helvetica", "B", 14)
            self.cell(0, 8, _safe(self.title_text, 120), new_x="LMARGIN", new_y="NEXT")
            if self.subtitle_text:
                self.set_font("Helvetica", "", 9)
                self.set_text_color(100, 100, 100)
                self.cell(0, 5, _safe(self.subtitle_text, 120), new_x="LMARGIN", new_y="NEXT")
                self.set_text_color(0, 0, 0)
            self.ln(4)

        def footer(self):
            self.set_y(-15)
            self.set_font("Helvetica", "I", 8)
            self.set_text_color(128, 128, 128)
            self.cell(0, 10, f"Page {self.page_no()}/{{nb}}", align="C")

    pdf = ReportPDF(orientation="L", format="A4")
    pdf.set_auto_page_break(auto=True, margin=20)
    pdf.alias_nb_pages()
    return pdf


def _stamp(pdf):
    """Add generation timestamp at current position."""
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    pdf.set_font("Helvetica", "I", 8)
    pdf.set_text_color(128, 128, 128)
    pdf.cell(0, 5, f"Generated: {now}", new_x="LMARGIN", new_y="NEXT")
    pdf.set_text_color(0, 0, 0)
    pdf.ln(2)


def _safe(text: str | None, max_len: int = 80) -> str:
    """Sanitise text for PDF cells (Latin-1 compatible)."""
    if not text:
        return "-"
    # Replace problematic Unicode characters with Latin-1 equivalents
    t = text.replace("\r\n", " ").replace("\n", " ").replace("\r", " ")
    t = t.replace("\u2014", "-").replace("\u2013", "-")  # em-dash, en-dash
    t = t.replace("\u2018", "'").replace("\u2019", "'")  # smart quotes
    t = t.replace("\u201c", '"').replace("\u201d", '"')  # smart double quotes
    t = t.replace("\u2026", "...").replace("\u00a0", " ")  # ellipsis, nbsp
    # Fallback: strip any remaining non-latin1 characters
    t = t.encode("latin-1", errors="replace").decode("latin-1")
    if len(t) > max_len:
        t = t[: max_len - 3] + "..."
    return t


def _table_header(pdf, columns: list[tuple[str, int]]):
    """Render a table header row with shaded background."""
    pdf.set_font("Helvetica", "B", 8)
    pdf.set_fill_color(41, 52, 74)  # dark blue
    pdf.set_text_color(255, 255, 255)
    for title, width in columns:
        pdf.cell(width, 7, title, border=1, fill=True)
    pdf.ln()
    pdf.set_text_color(0, 0, 0)


def _table_row(pdf, cells: list[tuple[str, int]], fill: bool = False):
    """Render a single table row."""
    pdf.set_font("Helvetica", "", 7)
    if fill:
        pdf.set_fill_color(240, 240, 248)
    for text_val, width in cells:
        pdf.cell(width, 6, _safe(text_val, 120), border=1, fill=fill)
    pdf.ln()


def _stream(pdf) -> StreamingResponse:
    """Convert FPDF to a StreamingResponse."""
    buf = BytesIO()
    buf.write(pdf.output())
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/pdf",
        headers={"Content-Disposition": f"inline; filename=report.pdf"},
    )


def _get_risk_count_map(db: Session) -> dict[str, int]:
    """Get count of risks linked to each control ID."""
    try:
        rows = db.execute(text(
            "SELECT elem AS control_id, COUNT(*)::int AS risk_count "
            "FROM risks "
            "CROSS JOIN LATERAL jsonb_array_elements_text(controls_annex_a::jsonb) AS elem "
            "WHERE controls_annex_a IS NOT NULL "
            "GROUP BY elem"
        )).fetchall()
        return {row[0]: row[1] for row in rows}
    except Exception:
        db.rollback()
        return {}


# ── SoA Report ───────────────────────────────────────────────────────────

@router.get("/soa/pdf")
def export_soa_pdf(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export Statement of Applicability as PDF."""
    controls = db.query(models.Control).order_by(models.Control.id).all()
    risk_map = _get_risk_count_map(db)
    entries = {e.control_id: e for e in db.query(models.SoAEntry).all()}

    pdf = _pdf()
    pdf.title_text = "Statement of Applicability (SoA) - ISO 27001:2022"
    pdf.subtitle_text = "Annex A Controls Applicability Matrix"
    pdf.add_page()
    _stamp(pdf)

    # Summary stats
    total = len(controls)
    excluded = sum(1 for c in controls if c.id in entries and not entries[c.id].is_applicable)
    applicable = total - excluded
    implemented = sum(
        1 for c in controls
        if c.id in entries
        and entries[c.id].is_applicable
        and entries[c.id].implementation_details
        and len(entries[c.id].implementation_details.strip()) > 10
    )

    pdf.set_font("Helvetica", "", 9)
    pdf.cell(60, 6, f"Total Controls: {total}")
    pdf.cell(60, 6, f"Applicable: {applicable}")
    pdf.cell(60, 6, f"Excluded: {excluded}")
    pdf.cell(60, 6, f"Documented: {implemented}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(4)

    # Table
    cols = [
        ("Control ID", 22),
        ("Title", 70),
        ("Domain", 30),
        ("Applicable", 20),
        ("Risks", 14),
        ("Justification", 60),
        ("Implementation Details", 61),
    ]
    _table_header(pdf, cols)

    for i, c in enumerate(controls):
        entry = entries.get(c.id)
        applicable_str = "No" if entry and not entry.is_applicable else "Yes"
        justification = entry.justification if entry else ""
        impl_details = entry.implementation_details if entry else ""
        risk_count = str(risk_map.get(c.id, 0))

        _table_row(pdf, [
            (c.id, 22),
            (c.title, 70),
            (c.domain, 30),
            (applicable_str, 20),
            (risk_count, 14),
            (justification, 60),
            (impl_details, 61),
        ], fill=i % 2 == 1)

    return _stream(pdf)


# ── Risk Register Report ─────────────────────────────────────────────────

@router.get("/risks/pdf")
def export_risk_register_pdf(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export Risk Register as PDF."""
    risks = db.query(models.Risk).order_by(models.Risk.id).all()
    categories = {c.id: c.name for c in db.query(models.RiskCategory).all()}
    owners = {o.id: o.name for o in db.query(models.RiskOwner).all()}

    pdf = _pdf()
    pdf.title_text = "Risk Register - ISO 27001:2022"
    pdf.subtitle_text = f"{len(risks)} risks identified"
    pdf.add_page()
    _stamp(pdf)

    # Summary
    if risks:
        high_critical = sum(1 for r in risks if r.risk_level and r.risk_level >= 15)
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(50, 6, f"Total Risks: {len(risks)}")
        pdf.cell(50, 6, f"High/Critical: {high_critical}")
        treated = sum(1 for r in risks if r.treatment_option != models.TreatmentOption.TBD)
        pdf.cell(50, 6, f"With Treatment: {treated}")
        review_set = sum(1 for r in risks if r.next_review_date)
        pdf.cell(50, 6, f"Review Scheduled: {review_set}", new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)

    cols = [
        ("Risk ID", 20),
        ("Title", 55),
        ("Category", 30),
        ("L", 8),
        ("I", 8),
        ("Score", 14),
        ("Level", 18),
        ("Treatment", 25),
        ("Status", 22),
        ("Owner", 30),
        ("Residual", 14),
        ("Next Review", 33),
    ]
    _table_header(pdf, cols)

    for i, r in enumerate(risks):
        score = r.risk_level or (r.likelihood * r.impact)
        if score >= 20:
            level = "CRITICAL"
        elif score >= 15:
            level = "HIGH"
        elif score >= 6:
            level = "MEDIUM"
        else:
            level = "LOW"

        cat_name = categories.get(r.risk_category_id, "-") if r.risk_category_id else "-"
        owner_name = owners.get(r.risk_owner_id, "-") if r.risk_owner_id else "-"
        residual = str(r.residual_risk) if r.residual_risk else "-"
        review_date = r.next_review_date.strftime("%Y-%m-%d") if r.next_review_date else "-"
        treatment = r.treatment_option.value if r.treatment_option else "TBD"

        _table_row(pdf, [
            (r.risk_id, 20),
            (r.title, 55),
            (cat_name, 30),
            (str(r.likelihood), 8),
            (str(r.impact), 8),
            (str(score), 14),
            (level, 18),
            (treatment, 25),
            (r.status.value if r.status else "UNPLANNED", 22),
            (owner_name, 30),
            (residual, 14),
            (review_date, 33),
        ], fill=i % 2 == 1)

    return _stream(pdf)


# ── Audit Findings Report ────────────────────────────────────────────────

@router.get("/audits/{audit_id}/pdf")
def export_audit_pdf(
    audit_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export a single Audit report with its findings as PDF."""
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")

    findings = (
        db.query(models.AuditFinding)
        .filter(models.AuditFinding.audit_id == audit_id)
        .order_by(models.AuditFinding.id)
        .all()
    )

    pdf = _pdf()
    pdf.title_text = f"Audit Report - {_safe(audit.title, 60)}"
    pdf.subtitle_text = f"{audit.audit_type.value} Audit | Status: {audit.status.value}"
    pdf.add_page()
    _stamp(pdf)

    # Audit metadata
    pdf.set_font("Helvetica", "", 9)
    meta = [
        ("Lead Auditor", audit.lead_auditor or "-"),
        ("Scope", _safe(audit.scope, 200) if audit.scope else "-"),
        ("Objectives", _safe(audit.objectives, 200) if audit.objectives else "-"),
        ("Planned", f"{audit.planned_start.strftime('%Y-%m-%d') if audit.planned_start else '?'} - {audit.planned_end.strftime('%Y-%m-%d') if audit.planned_end else '?'}"),
        ("Actual", f"{audit.actual_start.strftime('%Y-%m-%d') if audit.actual_start else '?'} - {audit.actual_end.strftime('%Y-%m-%d') if audit.actual_end else '?'}"),
    ]
    for label, value in meta:
        pdf.set_font("Helvetica", "B", 9)
        pdf.cell(30, 6, f"{label}:")
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0, 6, value, new_x="LMARGIN", new_y="NEXT")

    if audit.conclusion:
        pdf.ln(2)
        pdf.set_font("Helvetica", "B", 9)
        pdf.cell(30, 6, "Conclusion:")
        pdf.set_font("Helvetica", "", 9)
        pdf.multi_cell(0, 5, _safe(audit.conclusion, 500))

    pdf.ln(6)

    # Findings summary
    type_counts = {}
    status_counts = {}
    for f in findings:
        ft = f.finding_type.value if f.finding_type else "UNKNOWN"
        fs = f.status.value if f.status else "UNKNOWN"
        type_counts[ft] = type_counts.get(ft, 0) + 1
        status_counts[fs] = status_counts.get(fs, 0) + 1

    pdf.set_font("Helvetica", "B", 10)
    pdf.cell(0, 7, f"Findings ({len(findings)})", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("Helvetica", "", 9)
    if type_counts:
        summary_parts = [f"{k}: {v}" for k, v in sorted(type_counts.items())]
        pdf.cell(0, 6, "By type: " + " | ".join(summary_parts), new_x="LMARGIN", new_y="NEXT")
    if status_counts:
        summary_parts = [f"{k}: {v}" for k, v in sorted(status_counts.items())]
        pdf.cell(0, 6, "By status: " + " | ".join(summary_parts), new_x="LMARGIN", new_y="NEXT")
    pdf.ln(4)

    if findings:
        cols = [
            ("Type", 25),
            ("Title", 65),
            ("Description", 80),
            ("Control", 18),
            ("Status", 22),
            ("Evidence Ref", 35),
            ("Due Date", 32),
        ]
        _table_header(pdf, cols)

        for i, f in enumerate(findings):
            due = f.due_date.strftime("%Y-%m-%d") if f.due_date else "-"
            _table_row(pdf, [
                (f.finding_type.value if f.finding_type else "-", 25),
                (f.title, 65),
                (f.description or "-", 80),
                (f.control_id or "-", 18),
                (f.status.value if f.status else "-", 22),
                (f.evidence_ref or "-", 35),
                (due, 32),
            ], fill=i % 2 == 1)
    else:
        pdf.set_font("Helvetica", "I", 9)
        pdf.cell(0, 8, "No findings recorded for this audit.")

    return _stream(pdf)


# ── Additional Helpers ───────────────────────────────────────────────────

def _section_title(pdf, title: str):
    """Render a bold section heading."""
    pdf.set_font("Helvetica", "B", 10)
    pdf.set_text_color(41, 52, 74)
    pdf.cell(0, 7, title, new_x="LMARGIN", new_y="NEXT")
    pdf.set_text_color(0, 0, 0)
    pdf.ln(2)


def _kv_block(pdf, rows: list[tuple[str, str]]):
    """Render key-value pairs as a compact block."""
    for label, value in rows:
        pdf.set_font("Helvetica", "B", 9)
        pdf.cell(55, 6, f"{label}:")
        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0, 6, _safe(value, 200), new_x="LMARGIN", new_y="NEXT")


# ── Executive Summary Report ─────────────────────────────────────────────

@router.get("/executive/pdf")
def export_executive_summary_pdf(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export ISMS Executive Summary as PDF — overall posture overview."""
    now_utc = datetime.now(timezone.utc)

    # Gather stats
    total_controls = db.query(models.Control).count()
    implemented = db.query(models.Control).filter(
        models.Control.status == models.ControlStatus.IMPLEMENTED
    ).count()
    verified = db.query(models.Control).filter(
        models.Control.status == models.ControlStatus.VERIFIED
    ).count()
    in_progress = db.query(models.Control).filter(
        models.Control.status == models.ControlStatus.IN_PROGRESS
    ).count()

    total_risks = db.query(models.Risk).count()
    high_risks = db.query(models.Risk).filter(models.Risk.risk_level >= 15).count()
    critical_risks = db.query(models.Risk).filter(models.Risk.risk_level >= 20).count()

    total_assets = db.query(models.Asset).count()
    total_people = db.query(models.Person).count()
    total_vendors = db.query(models.Vendor).count()
    critical_vendors = db.query(models.Vendor).filter(
        models.Vendor.criticality == "Critical"
    ).count()
    total_documents = db.query(models.Document).count()
    approved_docs = db.query(models.Document).filter(
        models.Document.status == models.DocumentStatus.APPROVED
    ).count()

    total_incidents = db.query(models.Incident).count()
    open_incidents = db.query(models.Incident).filter(
        models.Incident.status.notin_([
            models.IncidentStatus.RESOLVED,
            models.IncidentStatus.CLOSED,
        ])
    ).count()

    total_ncs = db.query(models.NonConformity).count()
    open_ncs = db.query(models.NonConformity).filter(
        models.NonConformity.status.notin_([
            models.NCStatus.VERIFIED,
            models.NCStatus.CLOSED,
        ])
    ).count()

    total_bcp = db.query(models.BCPScenario).count()
    tested_bcp = db.query(models.BCPScenario).filter(
        models.BCPScenario.test_result.isnot(None)
    ).count()

    total_training = db.query(models.TrainingRecord).count()
    completed_training = db.query(models.TrainingRecord).filter(
        models.TrainingRecord.status == "Completed"
    ).count()
    training_pct = round(completed_training / total_training * 100, 1) if total_training else 0

    coverage = round((implemented + verified) / total_controls * 100, 1) if total_controls else 0

    total_evidence = db.query(models.Evidence).count()

    # Build PDF
    pdf = _pdf()
    pdf.title_text = "ISMS Executive Summary - ISO 27001:2022"
    pdf.subtitle_text = "Generated for management review"
    pdf.add_page()
    _stamp(pdf)

    # -- Section: Compliance Overview
    _section_title(pdf, "1. Compliance Overview")
    kv_rows = [
        ("ISO 27001 Coverage", f"{coverage}% ({implemented + verified} of {total_controls} controls implemented/verified)"),
        ("Controls In Progress", str(in_progress)),
        ("Total Risks Identified", str(total_risks)),
        ("High/Critical Risks", f"{high_risks + critical_risks} ({critical_risks} critical, {max(0, high_risks - critical_risks)} high)"),
        ("Training Completion", f"{training_pct}% ({completed_training} of {total_training} records)"),
        ("Evidence Collected", str(total_evidence)),
    ]
    _kv_block(pdf, kv_rows)
    pdf.ln(4)

    # -- Section: Asset & Resource Summary
    _section_title(pdf, "2. Asset & Resource Summary")
    kv_rows = [
        ("Total Assets", str(total_assets)),
        ("Total People", str(total_people)),
        ("Total Vendors", f"{total_vendors} ({critical_vendors} critical)"),
        ("Documents", f"{total_documents} ({approved_docs} approved)"),
    ]
    _kv_block(pdf, kv_rows)
    pdf.ln(4)

    # -- Section: Incidents & Non-Conformities
    _section_title(pdf, "3. Incidents & Non-Conformities")
    kv_rows = [
        ("Total Incidents", f"{total_incidents} ({open_incidents} open)"),
        ("Non-Conformities", f"{total_ncs} ({open_ncs} open)"),
        ("BCP Scenarios", f"{total_bcp} ({tested_bcp} tested)"),
    ]
    _kv_block(pdf, kv_rows)
    pdf.ln(4)

    # -- Section: Milestones
    _section_title(pdf, "4. Compliance Milestones")
    milestones = db.query(models.ComplianceMilestone).order_by(
        models.ComplianceMilestone.phase_order
    ).all()

    if milestones:
        cols = [("Phase", 14), ("Milestone", 80), ("Status", 30), ("Target Date", 35), ("Completed", 35)]
        _table_header(pdf, cols)
        for i, m in enumerate(milestones):
            target = m.target_date.strftime("%Y-%m-%d") if m.target_date else "-"
            completed = m.completed_date.strftime("%Y-%m-%d") if m.completed_date else "-"
            _table_row(pdf, [
                (str(m.phase_order), 14),
                (m.title, 80),
                (m.status.value if m.status else "-", 30),
                (target, 35),
                (completed, 35),
            ], fill=i % 2 == 1)

    return _stream(pdf)


# ── Asset Register Report ────────────────────────────────────────────────

@router.get("/assets/pdf")
def export_asset_register_pdf(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export Asset Register as PDF with CIA ratings."""
    assets = db.query(models.Asset).order_by(models.Asset.id).all()

    pdf = _pdf()
    pdf.title_text = "Asset Register - ISO 27001:2022"
    pdf.subtitle_text = f"{len(assets)} assets registered"
    pdf.add_page()
    _stamp(pdf)

    # Summary by type
    type_counts = {}
    for a in assets:
        t = a.type.value if a.type else "UNKNOWN"
        type_counts[t] = type_counts.get(t, 0) + 1

    if type_counts:
        pdf.set_font("Helvetica", "", 9)
        parts = [f"{k}: {v}" for k, v in sorted(type_counts.items())]
        pdf.cell(0, 6, "By type: " + " | ".join(parts), new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)

    cols = [
        ("ID", 12),
        ("Name", 70),
        ("Type", 28),
        ("Description", 90),
        ("C", 12),
        ("I", 12),
        ("A", 12),
        ("CIA Total", 20),
        ("Created", 30),
    ]
    _table_header(pdf, cols)

    for i, a in enumerate(assets):
        c_val = a.confidentiality or 1
        i_val = a.integrity or 1
        a_val = a.availability or 1
        total = c_val + i_val + a_val
        created = a.created_at.strftime("%Y-%m-%d") if a.created_at else "-"

        _table_row(pdf, [
            (str(a.id), 12),
            (a.name, 70),
            (a.type.value if a.type else "-", 28),
            (a.description or "-", 90),
            (str(c_val), 12),
            (str(i_val), 12),
            (str(a_val), 12),
            (str(total), 20),
            (created, 30),
        ], fill=i % 2 == 1)

    return _stream(pdf)


# ── Non-Conformity Register Report ───────────────────────────────────────

@router.get("/non-conformities/pdf")
def export_nc_register_pdf(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export Non-Conformity Register as PDF with CAPA details."""
    ncs = db.query(models.NonConformity).order_by(models.NonConformity.id).all()

    pdf = _pdf()
    pdf.title_text = "Non-Conformity Register - ISO 27001:2022"
    pdf.subtitle_text = f"{len(ncs)} non-conformities recorded"
    pdf.add_page()
    _stamp(pdf)

    # Summary
    if ncs:
        severity_counts = {}
        status_counts = {}
        for nc in ncs:
            sev = nc.severity.value if nc.severity else "UNKNOWN"
            st = nc.status.value if nc.status else "UNKNOWN"
            severity_counts[sev] = severity_counts.get(sev, 0) + 1
            status_counts[st] = status_counts.get(st, 0) + 1

        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0, 6, "By severity: " + " | ".join(f"{k}: {v}" for k, v in sorted(severity_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.cell(0, 6, "By status: " + " | ".join(f"{k}: {v}" for k, v in sorted(status_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)

    cols = [
        ("NC #", 20),
        ("Title", 55),
        ("Severity", 18),
        ("Status", 30),
        ("Root Cause", 50),
        ("Corrective Action", 50),
        ("Responsible", 28),
        ("Due Date", 26),
    ]
    _table_header(pdf, cols)

    for i, nc in enumerate(ncs):
        due = nc.due_date.strftime("%Y-%m-%d") if nc.due_date else "-"
        _table_row(pdf, [
            (nc.nc_number, 20),
            (nc.title, 55),
            (nc.severity.value if nc.severity else "-", 18),
            (nc.status.value if nc.status else "-", 30),
            (nc.root_cause or "-", 50),
            (nc.corrective_action or "-", 50),
            (nc.responsible or "-", 28),
            (due, 26),
        ], fill=i % 2 == 1)

    return _stream(pdf)


# ── Incident Register Report ────────────────────────────────────────────

@router.get("/incidents/pdf")
def export_incident_register_pdf(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export Incident Register as PDF."""
    incidents = db.query(models.Incident).order_by(models.Incident.id).all()

    pdf = _pdf()
    pdf.title_text = "Incident Register - ISO 27001:2022"
    pdf.subtitle_text = f"{len(incidents)} incidents recorded"
    pdf.add_page()
    _stamp(pdf)

    # Summary
    if incidents:
        sev_counts = {}
        status_counts = {}
        cat_counts = {}
        for inc in incidents:
            sev = inc.severity.value if inc.severity else "UNKNOWN"
            st = inc.status.value if inc.status else "UNKNOWN"
            cat = inc.category.value if inc.category else "UNKNOWN"
            sev_counts[sev] = sev_counts.get(sev, 0) + 1
            status_counts[st] = status_counts.get(st, 0) + 1
            cat_counts[cat] = cat_counts.get(cat, 0) + 1

        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0, 6, "By severity: " + " | ".join(f"{k}: {v}" for k, v in sorted(sev_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.cell(0, 6, "By status: " + " | ".join(f"{k}: {v}" for k, v in sorted(status_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.cell(0, 6, "By category: " + " | ".join(f"{k}: {v}" for k, v in sorted(cat_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)

    cols = [
        ("INC #", 20),
        ("Title", 55),
        ("Category", 32),
        ("Severity", 18),
        ("Status", 22),
        ("Reported", 26),
        ("Assigned To", 30),
        ("Root Cause", 50),
        ("Corrective Actions", 50),
    ]
    _table_header(pdf, cols)

    for i, inc in enumerate(incidents):
        reported = inc.reported_at.strftime("%Y-%m-%d") if inc.reported_at else "-"
        _table_row(pdf, [
            (inc.incident_number, 20),
            (inc.title, 55),
            (inc.category.value if inc.category else "-", 32),
            (inc.severity.value if inc.severity else "-", 18),
            (inc.status.value if inc.status else "-", 22),
            (reported, 26),
            (inc.assigned_to or "-", 30),
            (inc.root_cause or "-", 50),
            (inc.corrective_actions or "-", 50),
        ], fill=i % 2 == 1)

    return _stream(pdf)


# ── BCP Scenarios Report ─────────────────────────────────────────────────

@router.get("/bcp/pdf")
def export_bcp_register_pdf(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export Business Continuity Plan scenarios as PDF."""
    scenarios = db.query(models.BCPScenario).order_by(models.BCPScenario.id).all()

    pdf = _pdf()
    pdf.title_text = "Business Continuity Plan - ISO 27001:2022"
    pdf.subtitle_text = f"{len(scenarios)} scenarios documented"
    pdf.add_page()
    _stamp(pdf)

    # Summary
    if scenarios:
        status_counts = {}
        priority_counts = {}
        for s in scenarios:
            st = s.status.value if s.status else "UNKNOWN"
            pr = s.priority.value if s.priority else "UNKNOWN"
            status_counts[st] = status_counts.get(st, 0) + 1
            priority_counts[pr] = priority_counts.get(pr, 0) + 1

        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0, 6, "By status: " + " | ".join(f"{k}: {v}" for k, v in sorted(status_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.cell(0, 6, "By priority: " + " | ".join(f"{k}: {v}" for k, v in sorted(priority_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)

    cols = [
        ("BCP #", 20),
        ("Name", 55),
        ("Category", 32),
        ("Priority", 18),
        ("Status", 22),
        ("RTO (h)", 16),
        ("RPO (h)", 16),
        ("Responsible", 28),
        ("Last Tested", 26),
        ("Test Result", 22),
        ("Next Test", 26),
    ]
    _table_header(pdf, cols)

    for i, s in enumerate(scenarios):
        last_tested = s.last_tested.strftime("%Y-%m-%d") if s.last_tested else "-"
        next_test = s.next_test_date.strftime("%Y-%m-%d") if s.next_test_date else "-"
        test_result = s.test_result.value if s.test_result else "-"

        _table_row(pdf, [
            (s.scenario_number, 20),
            (s.name, 55),
            (s.category.value if s.category else "-", 32),
            (s.priority.value if s.priority else "-", 18),
            (s.status.value if s.status else "-", 22),
            (str(s.rto_hours) if s.rto_hours is not None else "-", 16),
            (str(s.rpo_hours) if s.rpo_hours is not None else "-", 16),
            (s.responsible or "-", 28),
            (last_tested, 26),
            (test_result, 22),
            (next_test, 26),
        ], fill=i % 2 == 1)

    return _stream(pdf)


# ── Training Compliance Report ───────────────────────────────────────────

@router.get("/training/pdf")
def export_training_report_pdf(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export Training Compliance report as PDF."""
    records = (
        db.query(models.TrainingRecord)
        .join(models.Person, models.TrainingRecord.person_id == models.Person.id)
        .order_by(models.Person.full_name, models.TrainingRecord.campaign_name)
        .all()
    )
    people_map = {p.id: p for p in db.query(models.Person).all()}

    pdf = _pdf()
    pdf.title_text = "Training Compliance Report - ISO 27001:2022"
    pdf.subtitle_text = f"{len(records)} training records"
    pdf.add_page()
    _stamp(pdf)

    # Summary
    total = len(records)
    completed = sum(1 for r in records if r.status == "Completed")
    overdue = sum(1 for r in records if r.status == "Overdue")
    assigned = sum(1 for r in records if r.status == "Assigned")
    pct = round(completed / total * 100, 1) if total else 0

    pdf.set_font("Helvetica", "", 9)
    pdf.cell(50, 6, f"Total Records: {total}")
    pdf.cell(50, 6, f"Completed: {completed} ({pct}%)")
    pdf.cell(50, 6, f"Assigned: {assigned}")
    pdf.cell(50, 6, f"Overdue: {overdue}", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(4)

    # Per-campaign summary
    campaign_stats = {}
    for r in records:
        cn = r.campaign_name or "Unknown"
        if cn not in campaign_stats:
            campaign_stats[cn] = {"total": 0, "completed": 0}
        campaign_stats[cn]["total"] += 1
        if r.status == "Completed":
            campaign_stats[cn]["completed"] += 1

    if campaign_stats:
        _section_title(pdf, "Campaign Summary")
        camp_cols = [("Campaign", 100), ("Total", 30), ("Completed", 30), ("Completion %", 30)]
        _table_header(pdf, camp_cols)
        for idx, (name, stats) in enumerate(sorted(campaign_stats.items())):
            cpct = round(stats["completed"] / stats["total"] * 100, 1) if stats["total"] else 0
            _table_row(pdf, [
                (name, 100),
                (str(stats["total"]), 30),
                (str(stats["completed"]), 30),
                (f"{cpct}%", 30),
            ], fill=idx % 2 == 1)
        pdf.ln(6)

    # Detail table
    _section_title(pdf, "Detailed Records")
    cols = [
        ("Person", 60),
        ("Department", 35),
        ("Campaign", 65),
        ("Status", 22),
        ("Due Date", 30),
        ("Completed At", 30),
    ]
    _table_header(pdf, cols)

    for i, r in enumerate(records):
        person = people_map.get(r.person_id)
        person_name = person.full_name if person else f"ID:{r.person_id}"
        dept = person.department if person and person.department else "-"
        due = r.due_date.strftime("%Y-%m-%d") if r.due_date else "-"
        completed_at = r.completed_at.strftime("%Y-%m-%d") if r.completed_at else "-"

        _table_row(pdf, [
            (person_name, 60),
            (dept, 35),
            (r.campaign_name or "-", 65),
            (r.status or "-", 22),
            (due, 30),
            (completed_at, 30),
        ], fill=i % 2 == 1)

    return _stream(pdf)


# ── Vendor Register Report ───────────────────────────────────────────────

@router.get("/vendors/pdf")
def export_vendor_register_pdf(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export Vendor Register as PDF."""
    vendors = db.query(models.Vendor).order_by(models.Vendor.name).all()

    pdf = _pdf()
    pdf.title_text = "Vendor Register - ISO 27001:2022"
    pdf.subtitle_text = f"{len(vendors)} vendors registered"
    pdf.add_page()
    _stamp(pdf)

    # Summary
    if vendors:
        crit_counts = {}
        status_counts = {}
        for v in vendors:
            cr = v.criticality or "Unknown"
            st = v.status or "Unknown"
            crit_counts[cr] = crit_counts.get(cr, 0) + 1
            status_counts[st] = status_counts.get(st, 0) + 1

        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0, 6, "By criticality: " + " | ".join(f"{k}: {v}" for k, v in sorted(crit_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.cell(0, 6, "By status: " + " | ".join(f"{k}: {v}" for k, v in sorted(status_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)

    cols = [
        ("Name", 55),
        ("Contact Name", 40),
        ("Contact Email", 50),
        ("Criticality", 22),
        ("Status", 20),
        ("Contract Start", 30),
        ("Contract End", 30),
        ("Description", 50),
    ]
    _table_header(pdf, cols)

    for i, v in enumerate(vendors):
        c_start = v.contract_start.strftime("%Y-%m-%d") if v.contract_start else "-"
        c_end = v.contract_end.strftime("%Y-%m-%d") if v.contract_end else "-"

        _table_row(pdf, [
            (v.name, 55),
            (v.contact_name or "-", 40),
            (v.contact_email or "-", 50),
            (v.criticality or "-", 22),
            (v.status or "-", 20),
            (c_start, 30),
            (c_end, 30),
            (v.description or "-", 50),
        ], fill=i % 2 == 1)

    return _stream(pdf)


# ── Document Register Report ─────────────────────────────────────────────

@router.get("/documents/pdf")
def export_document_register_pdf(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    """Export Document Register as PDF."""
    documents = db.query(models.Document).order_by(models.Document.code).all()

    pdf = _pdf()
    pdf.title_text = "Document Register - ISO 27001:2022"
    pdf.subtitle_text = f"{len(documents)} documents registered"
    pdf.add_page()
    _stamp(pdf)

    # Summary
    if documents:
        status_counts = {}
        type_counts = {}
        for d in documents:
            st = d.status.value if d.status else "UNKNOWN"
            dt = d.type or "Unknown"
            status_counts[st] = status_counts.get(st, 0) + 1
            type_counts[dt] = type_counts.get(dt, 0) + 1

        pdf.set_font("Helvetica", "", 9)
        pdf.cell(0, 6, "By status: " + " | ".join(f"{k}: {v}" for k, v in sorted(status_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.cell(0, 6, "By type: " + " | ".join(f"{k}: {v}" for k, v in sorted(type_counts.items())),
                 new_x="LMARGIN", new_y="NEXT")
        pdf.ln(4)

    cols = [
        ("Code", 22),
        ("Title", 65),
        ("Type", 25),
        ("Status", 22),
        ("Version", 16),
        ("Reviewer", 45),
        ("Next Review", 30),
        ("Description", 52),
    ]
    _table_header(pdf, cols)

    for i, d in enumerate(documents):
        next_review = d.next_review_date.strftime("%Y-%m-%d") if d.next_review_date else "-"

        _table_row(pdf, [
            (d.code, 22),
            (d.title, 65),
            (d.type or "-", 25),
            (d.status.value if d.status else "-", 22),
            (d.version or "-", 16),
            (d.reviewer_email or "-", 45),
            (next_review, 30),
            (d.description or "-", 52),
        ], fill=i % 2 == 1)

    return _stream(pdf)
