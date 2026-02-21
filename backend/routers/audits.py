from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from database import get_db
from routers.activity import log_activity
import models, schemas, dependencies

router = APIRouter(tags=["Audits"])


# ── Audit CRUD ────────────────────────────────────────────────────────

@router.get("", response_model=List[schemas.AuditSummary])
async def list_audits(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    query = db.query(models.Audit).order_by(models.Audit.created_at.desc())
    if status:
        try:
            status_enum = models.AuditStatus(status)
            query = query.filter(models.Audit.status == status_enum)
        except ValueError:
            pass
    audits = query.all()
    result = []
    for audit in audits:
        summary = schemas.AuditSummary.model_validate(audit)
        summary.finding_count = len(audit.findings)
        result.append(summary)
    return result


@router.post("", response_model=schemas.Audit, status_code=201)
async def create_audit(
    audit_in: schemas.AuditCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    db_audit = models.Audit(**audit_in.model_dump())
    db.add(db_audit)
    db.commit()
    db.refresh(db_audit)
    log_activity(db, action="created", entity_type="audit", entity_id=db_audit.id,
                 entity_title=db_audit.title, user_email=current_user.email)
    return db_audit


@router.get("/{audit_id}", response_model=schemas.Audit)
async def get_audit(
    audit_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")
    return audit


@router.put("/{audit_id}", response_model=schemas.Audit)
async def update_audit(
    audit_id: int,
    audit_in: schemas.AuditUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")
    for key, value in audit_in.model_dump(exclude_unset=True).items():
        setattr(audit, key, value)
    db.commit()
    db.refresh(audit)
    log_activity(db, action="updated", entity_type="audit", entity_id=audit.id,
                 entity_title=audit.title, user_email=current_user.email)
    return audit


@router.delete("/{audit_id}")
async def delete_audit(
    audit_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")
    title = audit.title
    db.delete(audit)
    db.commit()
    log_activity(db, action="deleted", entity_type="audit", entity_id=audit_id,
                 entity_title=title, user_email=current_user.email)
    return {"message": "Audit deleted successfully"}


# ── Audit Findings CRUD ──────────────────────────────────────────────

@router.get("/{audit_id}/findings", response_model=List[schemas.AuditFinding])
async def list_findings(
    audit_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")
    return db.query(models.AuditFinding).filter(
        models.AuditFinding.audit_id == audit_id
    ).order_by(models.AuditFinding.created_at.desc()).all()


@router.post("/{audit_id}/findings", response_model=schemas.AuditFinding, status_code=201)
async def create_finding(
    audit_id: int,
    finding_in: schemas.AuditFindingCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")
    data = finding_in.model_dump()
    data["audit_id"] = audit_id  # Override with path param
    db_finding = models.AuditFinding(**data)
    db.add(db_finding)
    db.commit()
    db.refresh(db_finding)
    log_activity(db, action="created", entity_type="finding", entity_id=db_finding.id,
                 entity_title=db_finding.title, user_email=current_user.email,
                 details=f"Audit: {audit.title}")
    return db_finding


@router.put("/findings/{finding_id}", response_model=schemas.AuditFinding)
async def update_finding(
    finding_id: int,
    finding_in: schemas.AuditFindingUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    finding = db.query(models.AuditFinding).filter(models.AuditFinding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found")
    for key, value in finding_in.model_dump(exclude_unset=True).items():
        setattr(finding, key, value)
    db.commit()
    db.refresh(finding)
    log_activity(db, action="updated", entity_type="finding", entity_id=finding.id,
                 entity_title=finding.title, user_email=current_user.email)
    return finding


@router.delete("/findings/{finding_id}")
async def delete_finding(
    finding_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized")
    finding = db.query(models.AuditFinding).filter(models.AuditFinding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found")
    title = finding.title
    db.delete(finding)
    db.commit()
    log_activity(db, action="deleted", entity_type="finding", entity_id=finding_id,
                 entity_title=title, user_email=current_user.email)
    return {"message": "Finding deleted successfully"}
