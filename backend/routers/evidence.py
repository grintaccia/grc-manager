import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from database import get_db
import models, schemas, dependencies
from routers.activity import log_activity

router = APIRouter(tags=["Evidence"])

UPLOAD_DIR = "uploads"
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

# File upload constraints
ALLOWED_EXTENSIONS = {
    ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".bmp",
    ".docx", ".doc", ".xlsx", ".xls", ".pptx",
    ".csv", ".txt", ".zip",
}
MAX_FILE_SIZE_MB = 10
MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024
MAX_BULK_FILES = 20


async def _validate_and_save_file(file: UploadFile) -> tuple[bytes, str, str]:
    """Validate extension & size, return (contents, extension, original_name).

    Raises HTTPException on validation failure.
    """
    original_name = file.filename or "unnamed"
    file_extension = os.path.splitext(original_name)[1].lower()
    if file_extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type '{file_extension}' not allowed. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}",
        )

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"File '{original_name}' exceeds maximum size of {MAX_FILE_SIZE_MB}MB",
        )

    return contents, file_extension, original_name


def _write_file(contents: bytes, extension: str) -> str:
    """Write contents to disk with a UUID filename. Returns the file path."""
    unique_filename = f"{uuid.uuid4()}{extension}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)
    with open(file_path, "wb") as buffer:
        buffer.write(contents)
    return file_path


# ── Single Upload (existing) ─────────────────────────────────────────

@router.post("/controls/{control_id}/evidence", response_model=schemas.EvidenceSchema)
async def upload_evidence(
    control_id: str,
    title: str,
    valid_until: Optional[datetime] = None,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to upload evidence")

    control = db.query(models.Control).filter(models.Control.id == control_id).first()
    if not control:
        raise HTTPException(status_code=404, detail="Control not found")

    contents, ext, original_name = await _validate_and_save_file(file)

    try:
        file_path = _write_file(contents, ext)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not save file: {str(e)}")

    db_evidence = models.Evidence(
        title=title,
        file_path=file_path,
        control_id=control_id,
        collected_by=current_user.full_name,
        valid_until=valid_until,
        is_automated=False,
    )
    db.add(db_evidence)
    db.commit()
    db.refresh(db_evidence)

    log_activity(
        db,
        action="created",
        entity_type="evidence",
        entity_id=str(db_evidence.id),
        entity_title=title,
        user_email=current_user.email,
        details=f"Uploaded to control {control_id}",
    )

    return db_evidence


# ── Bulk Upload (new) ────────────────────────────────────────────────

@router.post(
    "/controls/{control_id}/evidence/bulk",
    response_model=schemas.BulkEvidenceResponse,
)
async def bulk_upload_evidence(
    control_id: str,
    files: List[UploadFile] = File(...),
    title_prefix: Optional[str] = Query(None, description="Prefix for auto-generated titles"),
    valid_until: Optional[datetime] = Query(None, description="Shared expiry date for all files"),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Upload multiple evidence files at once for a control.

    Each file creates a separate Evidence record. Files that fail
    validation are reported in the `failed` list but do not block
    the rest of the batch.
    """
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to upload evidence")

    if len(files) > MAX_BULK_FILES:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {MAX_BULK_FILES} files per bulk upload",
        )

    control = db.query(models.Control).filter(models.Control.id == control_id).first()
    if not control:
        raise HTTPException(status_code=404, detail="Control not found")

    uploaded: list[models.Evidence] = []
    failed: list[dict] = []

    for idx, file in enumerate(files, start=1):
        original_name = file.filename or f"file_{idx}"
        try:
            contents, ext, _ = await _validate_and_save_file(file)
            file_path = _write_file(contents, ext)
        except HTTPException as exc:
            failed.append({"filename": original_name, "error": exc.detail})
            continue
        except Exception as exc:
            failed.append({"filename": original_name, "error": str(exc)})
            continue

        # Build title: prefix + original name, or just original name
        if title_prefix:
            evidence_title = f"{title_prefix} - {original_name}"
        else:
            evidence_title = original_name

        db_evidence = models.Evidence(
            title=evidence_title,
            file_path=file_path,
            control_id=control_id,
            collected_by=current_user.full_name,
            valid_until=valid_until,
            is_automated=False,
        )
        db.add(db_evidence)
        uploaded.append(db_evidence)

    if uploaded:
        db.commit()
        for ev in uploaded:
            db.refresh(ev)

        log_activity(
            db,
            action="created",
            entity_type="evidence",
            entity_id=control_id,
            entity_title=f"{len(uploaded)} evidence file(s)",
            user_email=current_user.email,
            details=f"Bulk uploaded to control {control_id}",
        )

    return schemas.BulkEvidenceResponse(
        uploaded=[schemas.EvidenceSchema.model_validate(ev) for ev in uploaded],
        failed=failed,
        total_uploaded=len(uploaded),
        total_failed=len(failed),
    )


# ── List / Download / Delete ─────────────────────────────────────────

# ── Manual evidence (link / note, no file) ───────────────────────────

@router.post(
    "/controls/{control_id}/evidence/manual",
    response_model=schemas.EvidenceSchema,
)
async def create_manual_evidence(
    control_id: str,
    payload: schemas.EvidenceCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Create evidence without file upload — URL link and/or text note."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to create evidence")

    if payload.control_id != control_id:
        raise HTTPException(status_code=400, detail="control_id in body does not match URL")

    control = db.query(models.Control).filter(models.Control.id == control_id).first()
    if not control:
        raise HTTPException(status_code=404, detail="Control not found")

    if not payload.url and not payload.notes:
        raise HTTPException(status_code=400, detail="Provide at least a URL or a note")

    db_evidence = models.Evidence(
        title=payload.title,
        url=payload.url,
        notes=payload.notes,
        control_id=control_id,
        collected_by=current_user.full_name,
        valid_until=payload.valid_until,
        is_automated=False,
    )
    db.add(db_evidence)
    db.commit()
    db.refresh(db_evidence)

    log_activity(
        db,
        action="created",
        entity_type="evidence",
        entity_id=str(db_evidence.id),
        entity_title=payload.title,
        user_email=current_user.email,
        details=f"Manual evidence for control {control_id}" + (
            f" (link)" if payload.url else " (note)"
        ),
    )

    return db_evidence


@router.patch("/evidence/{evidence_id}", response_model=schemas.EvidenceSchema)
async def update_evidence(
    evidence_id: int,
    payload: schemas.EvidenceUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Partial update — title, url, notes, valid_until."""
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to update evidence")

    db_evidence = db.query(models.Evidence).filter(models.Evidence.id == evidence_id).first()
    if not db_evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")

    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_evidence, field, value)

    db.commit()
    db.refresh(db_evidence)

    log_activity(
        db,
        action="updated",
        entity_type="evidence",
        entity_id=str(evidence_id),
        entity_title=db_evidence.title,
        user_email=current_user.email,
        details=f"Updated fields: {', '.join(update_data.keys())}",
    )

    return db_evidence


# ── List / Download / Delete ─────────────────────────────────────────

@router.get("/controls/{control_id}/evidence", response_model=List[schemas.EvidenceSchema])
async def list_evidence(
    control_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    return db.query(models.Evidence).filter(models.Evidence.control_id == control_id).all()


@router.get("/evidence/download/{evidence_id}")
async def download_evidence(
    evidence_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    evidence = db.query(models.Evidence).filter(models.Evidence.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")

    if not evidence.file_path or not os.path.exists(evidence.file_path):
        raise HTTPException(status_code=404, detail="File not found on server")

    return FileResponse(
        path=evidence.file_path,
        filename=evidence.title or os.path.basename(evidence.file_path),
        media_type="application/octet-stream",
    )


@router.delete("/evidence/{evidence_id}")
async def delete_evidence(
    evidence_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to delete evidence")

    db_evidence = db.query(models.Evidence).filter(models.Evidence.id == evidence_id).first()
    if not db_evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")

    title = db_evidence.title
    ctrl_id = db_evidence.control_id

    # Delete physical file
    if db_evidence.file_path and os.path.exists(db_evidence.file_path):
        try:
            os.remove(db_evidence.file_path)
        except Exception as e:
            print(f"Warning: Could not delete file {db_evidence.file_path}: {e}")

    db.delete(db_evidence)
    db.commit()

    log_activity(
        db,
        action="deleted",
        entity_type="evidence",
        entity_id=str(evidence_id),
        entity_title=title,
        user_email=current_user.email,
        details=f"Removed from control {ctrl_id}",
    )

    return {"message": "Evidence deleted successfully"}
