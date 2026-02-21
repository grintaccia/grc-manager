"""
User Management Router — Phase 14
Self-service /me endpoints + ADMIN-only user CRUD.

Endpoints:
    GET    /me                 — Get current user profile (any authenticated)
    POST   /me/change-password — Change own password (any authenticated)
    GET    /                   — List all users (admin)
    POST   /                   — Create a new local user (admin)
    GET    /{user_id}          — Get user detail (admin)
    PUT    /{user_id}          — Update user (name, role, is_active) (admin)
    DELETE /{user_id}          — Delete user (admin, cannot delete self)
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from database import get_db
from routers.activity import log_activity
import models, schemas, auth, dependencies

router = APIRouter(tags=["Users"])


# ── /me routes MUST come before /{user_id} to avoid path conflicts ───


@router.get("/me", response_model=schemas.User)
async def read_users_me(
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Return the currently authenticated user."""
    return current_user


@router.post("/me/change-password", status_code=200)
async def change_password(
    payload: schemas.ChangePassword,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Change the current user's password. Requires current password."""
    if current_user.source != "local":
        raise HTTPException(
            status_code=400,
            detail="Google-authenticated users cannot change password here",
        )
    if not current_user.hashed_password or not auth.verify_password(
        payload.current_password, current_user.hashed_password
    ):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    current_user.hashed_password = auth.get_password_hash(payload.new_password)
    db.commit()

    return {"detail": "Password changed successfully"}


# ── Admin CRUD ────────────────────────────────────────────────────────


@router.get("/", response_model=List[schemas.User])
async def list_users(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user),
):
    """Return all users ordered by creation date."""
    return db.query(models.User).order_by(models.User.created_at.desc()).all()


@router.post("/", response_model=schemas.User, status_code=201)
async def create_user(
    payload: schemas.AdminUserCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user),
):
    """Create a new local user with a temporary password."""
    existing = db.query(models.User).filter(models.User.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=409, detail="A user with this email already exists")

    user = models.User(
        email=payload.email,
        full_name=payload.full_name,
        role=payload.role,
        hashed_password=auth.get_password_hash(payload.password),
        source="local",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    log_activity(
        db,
        action="created",
        entity_type="user",
        entity_id=str(user.id),
        entity_title=user.email,
        user_email=current_user.email,
        details=f"Role: {user.role.value}",
    )

    return user


@router.get("/{user_id}", response_model=schemas.User)
async def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/{user_id}", response_model=schemas.User)
async def update_user(
    user_id: int,
    payload: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user),
):
    """Update a user's name, role, or active status."""
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Prevent admin from demoting or disabling themselves
    if user.id == current_user.id:
        if payload.role is not None and payload.role != models.Role.ADMIN:
            raise HTTPException(status_code=400, detail="Cannot change your own role")
        if payload.is_active is not None and not payload.is_active:
            raise HTTPException(status_code=400, detail="Cannot disable your own account")

    changes = []
    if payload.full_name is not None:
        user.full_name = payload.full_name
        changes.append(f"name → {payload.full_name}")
    if payload.role is not None:
        old_role = user.role.value
        user.role = payload.role
        changes.append(f"role {old_role} → {payload.role.value}")
    if payload.is_active is not None:
        user.is_active = payload.is_active
        changes.append("enabled" if payload.is_active else "disabled")

    db.commit()
    db.refresh(user)

    if changes:
        log_activity(
            db,
            action="updated",
            entity_type="user",
            entity_id=str(user.id),
            entity_title=user.email,
            user_email=current_user.email,
            details=", ".join(changes),
        )

    return user


@router.delete("/{user_id}", status_code=204)
async def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user),
):
    """Hard-delete a user. Cannot delete yourself."""
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    email = user.email
    db.delete(user)
    db.commit()

    log_activity(
        db,
        action="deleted",
        entity_type="user",
        entity_id=str(user_id),
        entity_title=email,
        user_email=current_user.email,
    )

    return None
