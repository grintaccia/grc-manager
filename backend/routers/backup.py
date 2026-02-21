"""Data Portability & Backup — Export/Import application data (JSON) and full DB dump (pg_dump)."""

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import inspect as sa_inspect
from datetime import datetime, timezone
from typing import Optional
import json
import subprocess
import io
import os

from database import get_db
import models
import dependencies

router = APIRouter(tags=["Backup & Export"])

# ── Module registry ────────────────────────────────────────────────────
# Maps module name -> SQLAlchemy model class for export/import
MODULE_REGISTRY = {
    "assets": models.Asset,
    "controls": models.Control,
    "risks": models.Risk,
    "risk_categories": models.RiskCategory,
    "risk_owners": models.RiskOwner,
    "evidence": models.Evidence,
    "people": models.Person,
    "vendors": models.Vendor,
    "documents": models.Document,
    "soa_entries": models.SoAEntry,
    "audits": models.Audit,
    "audit_findings": models.AuditFinding,
    "non_conformities": models.NonConformity,
    "incidents": models.Incident,
    "bcp_scenarios": models.BCPScenario,
    "training_records": models.TrainingRecord,
    "management_reviews": models.ManagementReview,
    "gap_assessments": models.GapAssessment,
    "activity_log": models.ActivityLog,
    "compliance_milestones": models.ComplianceMilestone,
    "organization_settings": models.OrganizationSetting,
    "control_guidance": models.ControlGuidance,
}

# Import order matters for FK constraints — parents before children
IMPORT_ORDER = [
    "organization_settings",
    "compliance_milestones",
    "risk_categories",
    "risk_owners",
    "controls",
    "control_guidance",
    "soa_entries",
    "assets",
    "people",
    "vendors",
    "documents",
    "risks",
    "evidence",
    "audits",
    "audit_findings",
    "non_conformities",
    "incidents",
    "bcp_scenarios",
    "training_records",
    "management_reviews",
    "gap_assessments",
    "activity_log",
]


def _serialize_row(row) -> dict:
    """Convert a SQLAlchemy model instance to a JSON-serializable dict."""
    mapper = sa_inspect(type(row))
    result = {}
    for col in mapper.columns:
        value = getattr(row, col.key)
        if value is None:
            result[col.key] = None
        elif isinstance(value, datetime):
            result[col.key] = value.isoformat()
        elif hasattr(value, 'value'):
            # Enum — store the string value
            result[col.key] = value.value
        else:
            result[col.key] = value
    return result


def _export_module(db: Session, module_name: str) -> list[dict]:
    """Export all rows for a given module."""
    model_cls = MODULE_REGISTRY.get(module_name)
    if not model_cls:
        raise HTTPException(status_code=400, detail=f"Unknown module: {module_name}")
    rows = db.query(model_cls).all()
    return [_serialize_row(row) for row in rows]


# ── Export endpoints ───────────────────────────────────────────────────

@router.get("/export")
def export_all(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Export ALL application data as a single JSON file."""
    data = {}
    module_counts = {}
    for module_name in MODULE_REGISTRY:
        rows = _export_module(db, module_name)
        data[module_name] = rows
        module_counts[module_name] = len(rows)

    payload = {
        "metadata": {
            "format": "grc-manager-backup",
            "version": "1.0",
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "exported_by": current_user.email,
            "modules": list(MODULE_REGISTRY.keys()),
            "record_counts": module_counts,
        },
        "data": data,
    }

    json_bytes = json.dumps(payload, indent=2, ensure_ascii=False).encode("utf-8")
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"grc_backup_{timestamp}.json"

    return StreamingResponse(
        io.BytesIO(json_bytes),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/export/{module_name}")
def export_module(
    module_name: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Export a single module's data as JSON."""
    if module_name not in MODULE_REGISTRY:
        available = ", ".join(sorted(MODULE_REGISTRY.keys()))
        raise HTTPException(status_code=400, detail=f"Unknown module: {module_name}. Available: {available}")

    rows = _export_module(db, module_name)

    payload = {
        "metadata": {
            "format": "grc-manager-backup",
            "version": "1.0",
            "exported_at": datetime.now(timezone.utc).isoformat(),
            "exported_by": current_user.email,
            "modules": [module_name],
            "record_counts": {module_name: len(rows)},
        },
        "data": {module_name: rows},
    }

    json_bytes = json.dumps(payload, indent=2, ensure_ascii=False).encode("utf-8")
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"grc_{module_name}_{timestamp}.json"

    return StreamingResponse(
        io.BytesIO(json_bytes),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/modules")
def list_modules(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """List available modules with current record counts."""
    counts = {}
    for module_name, model_cls in MODULE_REGISTRY.items():
        counts[module_name] = db.query(model_cls).count()
    return {"modules": counts}


# ── Import endpoint ────────────────────────────────────────────────────

@router.post("/import")
def import_data(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Import application data from a JSON backup file.

    Strategy: UPSERT — existing records (matched by PK) are updated,
    new records are inserted. Uses merge() for conflict resolution.
    """
    if not current_user.role == models.Role.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can import data")

    try:
        content = file.file.read()
        payload = json.loads(content)
    except (json.JSONDecodeError, UnicodeDecodeError) as e:
        raise HTTPException(status_code=400, detail=f"Invalid JSON file: {str(e)}")

    # Validate structure
    if "metadata" not in payload or "data" not in payload:
        raise HTTPException(status_code=400, detail="Invalid backup format: missing 'metadata' or 'data' keys")

    if payload["metadata"].get("format") != "grc-manager-backup":
        raise HTTPException(status_code=400, detail="Invalid backup format: unrecognized format identifier")

    data = payload["data"]
    results = {"imported": {}, "errors": {}}

    # Import in FK-safe order
    for module_name in IMPORT_ORDER:
        if module_name not in data:
            continue

        model_cls = MODULE_REGISTRY.get(module_name)
        if not model_cls:
            results["errors"][module_name] = "Unknown module"
            continue

        rows = data[module_name]
        imported_count = 0
        module_errors = []

        for row_data in rows:
            try:
                # Convert datetime strings back to datetime objects
                mapper = sa_inspect(model_cls)
                clean_data = {}
                for col in mapper.columns:
                    if col.key not in row_data:
                        continue
                    value = row_data[col.key]
                    if value is None:
                        clean_data[col.key] = None
                    elif hasattr(col.type, 'impl') and str(col.type.impl) == 'DATETIME':
                        # Enum wrapped DateTime — shouldn't happen, but safety
                        clean_data[col.key] = datetime.fromisoformat(value) if isinstance(value, str) else value
                    elif str(col.type).startswith("DATETIME"):
                        clean_data[col.key] = datetime.fromisoformat(value) if isinstance(value, str) else value
                    else:
                        clean_data[col.key] = value

                instance = model_cls(**clean_data)
                db.merge(instance)  # UPSERT: insert or update by PK
                imported_count += 1
            except Exception as e:
                module_errors.append(f"Row error: {str(e)[:100]}")

        results["imported"][module_name] = imported_count
        if module_errors:
            results["errors"][module_name] = module_errors[:5]  # Cap errors per module

    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database commit failed: {str(e)[:200]}")

    return {
        "message": "Import completed",
        "imported_by": current_user.email,
        "results": results,
    }


# ── Database dump (pg_dump) ────────────────────────────────────────────

def _get_pg_env() -> dict:
    """Build environment dict for pg_dump from DATABASE_URL or env vars."""
    db_url = os.environ.get("DATABASE_URL", "")
    # Parse: postgresql://user:pass@host:port/dbname
    if db_url.startswith("postgresql://"):
        parts = db_url.replace("postgresql://", "")
        userpass, hostdb = parts.split("@", 1)
        user, password = userpass.split(":", 1)
        hostport, dbname = hostdb.split("/", 1)
        host, port = hostport.split(":", 1) if ":" in hostport else (hostport, "5432")
    else:
        user = os.environ.get("POSTGRES_USER", "postgres")
        password = os.environ.get("POSTGRES_PASSWORD", "postgres")
        host = os.environ.get("POSTGRES_SERVER", "postgres")
        port = os.environ.get("POSTGRES_PORT", "5432")
        dbname = os.environ.get("POSTGRES_DB", "grc_db")

    return {
        "PGHOST": host,
        "PGPORT": port,
        "PGUSER": user,
        "PGPASSWORD": password,
        "PGDATABASE": dbname,
    }


@router.get("/db-dump")
def database_dump(
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Generate a full PostgreSQL dump (pg_dump) as a downloadable .sql file."""
    if not current_user.role == models.Role.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can create database dumps")

    pg_env = _get_pg_env()
    env = {**os.environ, **pg_env}

    try:
        result = subprocess.run(
            ["pg_dump", "--no-owner", "--no-acl", "--clean", "--if-exists"],
            capture_output=True,
            env=env,
            timeout=120,
        )
        if result.returncode != 0:
            stderr = result.stderr.decode("utf-8", errors="replace")[:500]
            raise HTTPException(status_code=500, detail=f"pg_dump failed: {stderr}")

        sql_bytes = result.stdout
    except FileNotFoundError:
        raise HTTPException(
            status_code=500,
            detail="pg_dump not found. The postgresql-client package may not be installed in this container.",
        )
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=500, detail="pg_dump timed out after 120 seconds")

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    filename = f"grc_db_dump_{timestamp}.sql"

    return StreamingResponse(
        io.BytesIO(sql_bytes),
        media_type="application/sql",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
