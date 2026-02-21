"""
CSV Import — bulk import for Assets, People, Vendors, Risks.

Each endpoint accepts a CSV file upload, validates rows, and returns
a detailed result with created/skipped/failed counts and per-row errors.
Also provides template download for each entity type.
"""

import csv
import io
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func as sql_func
from database import get_db
import models, dependencies
from routers.activity import log_activity

router = APIRouter(tags=["CSV Import"])

# ── CSV Column Definitions (for templates + validation) ──────────────

ENTITY_COLUMNS = {
    "assets": {
        "required": ["name", "type"],
        "optional": ["description", "confidentiality", "integrity", "availability"],
        "help": {
            "name": "Asset name (e.g. 'Production Database')",
            "type": "DATA | HARDWARE | SOFTWARE | PEOPLE | SERVICE | VENDOR | LOCATION",
            "description": "Free text description",
            "confidentiality": "1-5 (default: 1)",
            "integrity": "1-5 (default: 1)",
            "availability": "1-5 (default: 1)",
        },
    },
    "people": {
        "required": ["email", "full_name"],
        "optional": ["department", "job_title", "manager_email", "is_privileged", "status"],
        "help": {
            "email": "Valid email address",
            "full_name": "Full name",
            "department": "Department (e.g. 'IT', 'HR')",
            "job_title": "Job title",
            "manager_email": "Manager's email",
            "is_privileged": "true | false (default: false)",
            "status": "active | inactive (default: active)",
        },
    },
    "vendors": {
        "required": ["name", "criticality", "status"],
        "optional": ["contact_name", "contact_email", "contract_start", "contract_end", "description"],
        "help": {
            "name": "Vendor name",
            "criticality": "Low | Medium | High | Critical",
            "status": "Active | Inactive",
            "contact_name": "Contact person name",
            "contact_email": "Contact email",
            "contract_start": "YYYY-MM-DD",
            "contract_end": "YYYY-MM-DD",
            "description": "Free text description",
        },
    },
    "risks": {
        "required": ["title", "description", "asset_id", "likelihood", "impact"],
        "optional": ["threat", "vulnerability", "treatment_option", "status"],
        "help": {
            "title": "Risk title",
            "description": "Risk description",
            "asset_id": "ID of linked asset (integer)",
            "likelihood": "1-5",
            "impact": "1-5",
            "threat": "Threat description",
            "vulnerability": "Vulnerability description",
            "treatment_option": "TBD | MITIGATE | TRANSFER_SHARE | ACCEPT | AVOID (default: TBD)",
            "status": "UNPLANNED | PLANNED | IN_PROGRESS | ACCEPTED | IMPLEMENTED (default: UNPLANNED)",
        },
    },
}

VALID_ENTITY_TYPES = list(ENTITY_COLUMNS.keys())

# ── Helpers ──────────────────────────────────────────────────────────

def _parse_bool(val: str) -> bool:
    return val.strip().lower() in ("true", "1", "yes", "si", "sì")

def _parse_int(val: str, field: str, min_val: int = None, max_val: int = None) -> int:
    try:
        n = int(val.strip())
    except ValueError:
        raise ValueError(f"'{field}' must be an integer, got '{val}'")
    if min_val is not None and n < min_val:
        raise ValueError(f"'{field}' must be >= {min_val}, got {n}")
    if max_val is not None and n > max_val:
        raise ValueError(f"'{field}' must be <= {max_val}, got {n}")
    return n

def _parse_datetime(val: str, field: str):
    """Parse YYYY-MM-DD or YYYY-MM-DDTHH:MM:SS into datetime."""
    from datetime import datetime
    val = val.strip()
    if not val:
        return None
    for fmt in ("%Y-%m-%d", "%Y-%m-%dT%H:%M:%S", "%d/%m/%Y"):
        try:
            return datetime.strptime(val, fmt)
        except ValueError:
            continue
    raise ValueError(f"'{field}' must be a date (YYYY-MM-DD), got '{val}'")


def _generate_risk_id(db: Session) -> str:
    result = db.query(sql_func.max(models.Risk.id)).scalar()
    next_num = (result or 0) + 1
    return f"RISK-{next_num:03d}"


# ── Row Parsers (one per entity type) ────────────────────────────────

def _parse_asset_row(row: dict) -> dict:
    """Parse and validate one CSV row for Asset import."""
    name = row.get("name", "").strip()
    if not name:
        raise ValueError("'name' is required")

    type_val = row.get("type", "").strip().upper()
    valid_types = [t.value for t in models.AssetType]
    if type_val not in valid_types:
        raise ValueError(f"'type' must be one of {valid_types}, got '{type_val}'")

    data = {"name": name, "type": type_val}

    if row.get("description", "").strip():
        data["description"] = row["description"].strip()
    for field in ("confidentiality", "integrity", "availability"):
        val = row.get(field, "").strip()
        if val:
            data[field] = _parse_int(val, field, 1, 5)

    return data


def _parse_person_row(row: dict) -> dict:
    """Parse and validate one CSV row for Person import."""
    email = row.get("email", "").strip().lower()
    if not email or "@" not in email:
        raise ValueError("'email' must be a valid email address")

    full_name = row.get("full_name", "").strip()
    if not full_name:
        raise ValueError("'full_name' is required")

    data = {"email": email, "full_name": full_name}

    for field in ("department", "job_title", "manager_email"):
        val = row.get(field, "").strip()
        if val:
            data[field] = val

    if row.get("is_privileged", "").strip():
        data["is_privileged"] = _parse_bool(row["is_privileged"])

    status = row.get("status", "").strip().lower()
    if status:
        if status not in ("active", "inactive"):
            raise ValueError(f"'status' must be 'active' or 'inactive', got '{status}'")
        data["status"] = status

    return data


def _parse_vendor_row(row: dict) -> dict:
    """Parse and validate one CSV row for Vendor import."""
    name = row.get("name", "").strip()
    if not name:
        raise ValueError("'name' is required")

    criticality = row.get("criticality", "").strip()
    valid_crit = ["Low", "Medium", "High", "Critical"]
    # Case-insensitive match
    crit_match = next((c for c in valid_crit if c.lower() == criticality.lower()), None)
    if not crit_match:
        raise ValueError(f"'criticality' must be one of {valid_crit}, got '{criticality}'")

    status = row.get("status", "").strip()
    valid_status = ["Active", "Inactive"]
    stat_match = next((s for s in valid_status if s.lower() == status.lower()), None)
    if not stat_match:
        raise ValueError(f"'status' must be one of {valid_status}, got '{status}'")

    data = {"name": name, "criticality": crit_match, "status": stat_match}

    for field in ("contact_name", "description"):
        val = row.get(field, "").strip()
        if val:
            data[field] = val

    contact_email = row.get("contact_email", "").strip()
    if contact_email:
        if "@" not in contact_email:
            raise ValueError(f"'contact_email' must be a valid email, got '{contact_email}'")
        data["contact_email"] = contact_email

    for date_field in ("contract_start", "contract_end"):
        val = row.get(date_field, "").strip()
        if val:
            data[date_field] = _parse_datetime(val, date_field)

    return data


def _parse_risk_row(row: dict, db: Session) -> dict:
    """Parse and validate one CSV row for Risk import."""
    title = row.get("title", "").strip()
    if not title:
        raise ValueError("'title' is required")

    description = row.get("description", "").strip()
    if not description:
        raise ValueError("'description' is required")

    asset_id = _parse_int(row.get("asset_id", ""), "asset_id", 1)
    # Verify asset exists
    asset = db.query(models.Asset).filter(models.Asset.id == asset_id).first()
    if not asset:
        raise ValueError(f"Asset with id={asset_id} does not exist")

    likelihood = _parse_int(row.get("likelihood", ""), "likelihood", 1, 5)
    impact = _parse_int(row.get("impact", ""), "impact", 1, 5)

    data = {
        "title": title,
        "description": description,
        "asset_id": asset_id,
        "likelihood": likelihood,
        "impact": impact,
        "risk_level": likelihood * impact,
        "risk_id": _generate_risk_id(db),
    }

    for field in ("threat", "vulnerability"):
        val = row.get(field, "").strip()
        if val:
            data[field] = val

    treatment = row.get("treatment_option", "").strip().upper()
    if treatment:
        valid_treatments = [t.value for t in models.TreatmentOption]
        if treatment not in valid_treatments:
            raise ValueError(f"'treatment_option' must be one of {valid_treatments}, got '{treatment}'")
        data["treatment_option"] = treatment

    status = row.get("status", "").strip().upper()
    if status:
        valid_statuses = [s.value for s in models.RiskStatus]
        if status not in valid_statuses:
            raise ValueError(f"'status' must be one of {valid_statuses}, got '{status}'")
        data["status"] = status

    return data


# ── Template Download Endpoint ───────────────────────────────────────

@router.get("/template/{entity_type}")
async def download_csv_template(
    entity_type: str,
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Download a CSV template for the given entity type."""
    if entity_type not in VALID_ENTITY_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid entity type. Must be one of: {VALID_ENTITY_TYPES}",
        )

    spec = ENTITY_COLUMNS[entity_type]
    columns = spec["required"] + spec["optional"]

    output = io.StringIO()
    writer = csv.writer(output)

    # Header row
    writer.writerow(columns)

    # Help row (commented)
    help_row = [spec["help"].get(col, "") for col in columns]
    writer.writerow(help_row)

    content = output.getvalue()
    return StreamingResponse(
        io.BytesIO(content.encode("utf-8-sig")),  # BOM for Excel compatibility
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={entity_type}_template.csv"},
    )


# ── Import Endpoint ──────────────────────────────────────────────────

@router.post("/{entity_type}")
async def import_csv(
    entity_type: str,
    file: UploadFile = File(...),
    skip_duplicates: bool = Query(True, description="Skip rows that would cause duplicates"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Import entities from a CSV file.
    
    Returns detailed results: created count, skipped count, errors per row.
    Two-pass approach: validate all rows first, then insert all valid ones.
    """
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to import data")

    if entity_type not in VALID_ENTITY_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid entity type. Must be one of: {VALID_ENTITY_TYPES}",
        )

    # Read and decode CSV
    try:
        raw = await file.read()
        # Try UTF-8 first (with BOM handling), then latin-1
        try:
            text = raw.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = raw.decode("latin-1")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read CSV file: {str(e)}")

    reader = csv.DictReader(io.StringIO(text))

    # Validate headers
    if not reader.fieldnames:
        raise HTTPException(status_code=400, detail="CSV file is empty or has no headers")

    csv_columns = [c.strip().lower() for c in reader.fieldnames]
    spec = ENTITY_COLUMNS[entity_type]
    missing_required = [c for c in spec["required"] if c not in csv_columns]
    if missing_required:
        raise HTTPException(
            status_code=400,
            detail=f"Missing required columns: {missing_required}. "
                   f"Required: {spec['required']}. Found: {csv_columns}",
        )

    # Normalize rows
    rows = []
    for row in reader:
        normalized = {k.strip().lower(): v for k, v in row.items()}
        rows.append(normalized)

    if len(rows) == 0:
        raise HTTPException(status_code=400, detail="CSV file has headers but no data rows")

    if len(rows) > 500:
        raise HTTPException(status_code=400, detail=f"CSV has {len(rows)} rows. Maximum is 500 per import.")

    # ── Pass 1: Validate all rows and collect parsed data ────────────
    valid_items: list[dict] = []
    skipped = 0
    errors: List[dict] = []

    # For risk import, pre-calculate risk IDs
    if entity_type == "risks":
        max_risk_id = db.query(sql_func.max(models.Risk.id)).scalar() or 0

    for i, row in enumerate(rows, start=2):  # row 1 = header
        try:
            # Skip empty rows
            if all(not v.strip() for v in row.values()):
                continue

            if entity_type == "assets":
                data = _parse_asset_row(row)

            elif entity_type == "people":
                data = _parse_person_row(row)
                # Check for duplicate email
                existing = db.query(models.Person).filter(
                    models.Person.email == data["email"]
                ).first()
                if existing:
                    if skip_duplicates:
                        skipped += 1
                        continue
                    else:
                        raise ValueError(f"Person with email '{data['email']}' already exists")

            elif entity_type == "vendors":
                data = _parse_vendor_row(row)
                # Check for duplicate name
                existing = db.query(models.Vendor).filter(
                    models.Vendor.name == data["name"]
                ).first()
                if existing:
                    if skip_duplicates:
                        skipped += 1
                        continue
                    else:
                        raise ValueError(f"Vendor '{data['name']}' already exists")

            elif entity_type == "risks":
                data = _parse_risk_row(row, db)
                # Override risk_id with sequential counter
                max_risk_id += 1
                data["risk_id"] = f"RISK-{max_risk_id:03d}"

            valid_items.append({"row": i, "data": data})

        except Exception as e:
            errors.append({"row": i, "error": str(e)})

    # ── Pass 2: Insert all valid items in a single transaction ───────
    created = 0
    model_map = {
        "assets": models.Asset,
        "people": models.Person,
        "vendors": models.Vendor,
        "risks": models.Risk,
    }

    if valid_items:
        try:
            for item in valid_items:
                db_obj = model_map[entity_type](**item["data"])
                db.add(db_obj)
            db.commit()
            created = len(valid_items)
        except Exception as e:
            db.rollback()
            raise HTTPException(
                status_code=500,
                detail=f"Database insert failed: {str(e)}. No rows were imported.",
            )

    # Log activity
    if created > 0:
        log_activity(
            db,
            action="created",
            entity_type=entity_type,
            entity_id="csv-import",
            entity_title=f"CSV import: {created} {entity_type}",
            user_email=current_user.email,
            details=f"Imported {created}, skipped {skipped}, errors {len(errors)}",
        )

    return {
        "entity_type": entity_type,
        "total_rows": len(rows),
        "created": created,
        "skipped": skipped,
        "error_count": len(errors),
        "errors": errors[:50],  # Cap at 50 errors to avoid huge responses
    }


# ── List valid entity types ──────────────────────────────────────────

@router.get("/")
async def list_import_types(
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """List available entity types for CSV import with column info."""
    result = {}
    for entity_type, spec in ENTITY_COLUMNS.items():
        result[entity_type] = {
            "required_columns": spec["required"],
            "optional_columns": spec["optional"],
            "column_help": spec["help"],
        }
    return result
