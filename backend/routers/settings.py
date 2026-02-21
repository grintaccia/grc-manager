"""
Settings router — manage application configuration via UI.

Sections:
  - General:      org name, industry, scope, employee count, cert target date
  - Integrations: Google Client ID, OpenAI API key / model
  - Security:     token expiry, CORS origins
  - Public:       non-authenticated endpoint for Login page (google_client_id)
"""

from __future__ import annotations

import json
import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
import models, schemas, dependencies
from routers.activity import log_activity

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Settings"])


# ── Helpers (same pattern as onboarding.py) ──────────────────────────

def _get(db: Session, key: str) -> Optional[str]:
    row = db.query(models.OrganizationSetting).filter(
        models.OrganizationSetting.key == key
    ).first()
    return row.value if row else None


def _set(db: Session, key: str, value: Optional[str]):
    row = db.query(models.OrganizationSetting).filter(
        models.OrganizationSetting.key == key
    ).first()
    if row:
        row.value = value
    else:
        db.add(models.OrganizationSetting(key=key, value=value))


def _mask_api_key(key: Optional[str]) -> tuple[bool, Optional[str]]:
    """Return (is_configured, hint_last_4_chars)."""
    if not key:
        return False, None
    hint = key[-4:] if len(key) >= 4 else "****"
    return True, f"...{hint}"


def _env_fallback(key: str) -> Optional[str]:
    """Get env-based fallback for a setting key."""
    from config import settings as env
    _map = {
        "google_client_id": env.GOOGLE_CLIENT_ID,
        "openai_api_key": env.OPENAI_API_KEY,
        "openai_model": env.OPENAI_MODEL,
        "access_token_expire_minutes": str(env.ACCESS_TOKEN_EXPIRE_MINUTES),
    }
    val = _map.get(key)
    # Don't return placeholder/mock values from env
    if val and val not in ("mock_client_id", "mock_client_secret", "None", ""):
        return str(val)
    return None


def _effective(db: Session, key: str) -> Optional[str]:
    """DB value first, then env fallback."""
    return _get(db, key) or _env_fallback(key)


# ── General Settings ─────────────────────────────────────────────────

@router.get("/general", response_model=schemas.GeneralSettings)
async def get_general_settings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    return schemas.GeneralSettings(
        org_name=_get(db, "org_name"),
        industry=_get(db, "industry"),
        scope_description=_get(db, "scope_description"),
        employee_count=_get(db, "employee_count"),
        certification_target_date=_get(db, "certification_target_date"),
    )


@router.put("/general", response_model=schemas.GeneralSettings)
async def update_general_settings(
    payload: schemas.GeneralSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user),
):
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        _set(db, key, value if value else None)
    db.commit()

    log_activity(
        db,
        action="updated",
        entity_type="settings",
        entity_id="general",
        entity_title="General Settings",
        user_email=current_user.email,
        details=f"Updated fields: {', '.join(data.keys())}",
    )

    return await get_general_settings(db=db, current_user=current_user)


# ── Integration Settings ─────────────────────────────────────────────

@router.get("/integrations", response_model=schemas.IntegrationSettings)
async def get_integration_settings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user),
):
    google_cid = _effective(db, "google_client_id")
    openai_key = _effective(db, "openai_api_key")
    openai_model = _effective(db, "openai_model") or "gpt-4o-mini"

    configured, hint = _mask_api_key(openai_key)

    return schemas.IntegrationSettings(
        google_client_id=google_cid,
        openai_api_key_configured=configured,
        openai_api_key_hint=hint,
        openai_model=openai_model,
    )


@router.put("/integrations", response_model=schemas.IntegrationSettings)
async def update_integration_settings(
    payload: schemas.IntegrationSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user),
):
    data = payload.model_dump(exclude_unset=True)
    changes: list[str] = []

    if "google_client_id" in data:
        val = data["google_client_id"]
        _set(db, "google_client_id", val if val else None)
        changes.append("google_client_id")

    if "openai_api_key" in data:
        val = data["openai_api_key"]
        if val == "":
            _set(db, "openai_api_key", None)
            changes.append("openai_api_key (cleared)")
        elif val:
            _set(db, "openai_api_key", val)
            changes.append("openai_api_key")

    if "openai_model" in data:
        val = data["openai_model"]
        _set(db, "openai_model", val if val else "gpt-4o-mini")
        changes.append("openai_model")

    db.commit()

    if changes:
        log_activity(
            db,
            action="updated",
            entity_type="settings",
            entity_id="integrations",
            entity_title="Integration Settings",
            user_email=current_user.email,
            details=f"Updated: {', '.join(changes)}",
        )

    return await get_integration_settings(db=db, current_user=current_user)


# ── Security Settings ────────────────────────────────────────────────

_DEFAULT_CORS = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
]


@router.get("/security", response_model=schemas.SecuritySettings)
async def get_security_settings(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user),
):
    expire_str = _effective(db, "access_token_expire_minutes")
    try:
        expire = int(expire_str) if expire_str else 30
    except (TypeError, ValueError):
        expire = 30

    cors_raw = _get(db, "cors_origins")
    if cors_raw:
        try:
            cors = json.loads(cors_raw)
        except json.JSONDecodeError:
            cors = _DEFAULT_CORS
    else:
        cors = _DEFAULT_CORS

    return schemas.SecuritySettings(
        access_token_expire_minutes=expire,
        cors_origins=cors,
    )


@router.put("/security", response_model=schemas.SecuritySettings)
async def update_security_settings(
    payload: schemas.SecuritySettingsUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user),
):
    data = payload.model_dump(exclude_unset=True)
    changes: list[str] = []

    if "access_token_expire_minutes" in data and data["access_token_expire_minutes"] is not None:
        val = data["access_token_expire_minutes"]
        if val < 5 or val > 1440:
            raise HTTPException(400, "Token expiry must be between 5 and 1440 minutes")
        _set(db, "access_token_expire_minutes", str(val))
        changes.append(f"access_token_expire_minutes={val}")

    if "cors_origins" in data and data["cors_origins"] is not None:
        origins = data["cors_origins"]
        # Validate: each must look like a URL
        for o in origins:
            if not (o.startswith("http://") or o.startswith("https://")):
                raise HTTPException(400, f"Invalid CORS origin: {o}")
        _set(db, "cors_origins", json.dumps(origins))
        changes.append(f"cors_origins ({len(origins)} entries)")

    db.commit()

    if changes:
        log_activity(
            db,
            action="updated",
            entity_type="settings",
            entity_id="security",
            entity_title="Security Settings",
            user_email=current_user.email,
            details=f"Updated: {', '.join(changes)}. CORS changes require service restart.",
        )

    return await get_security_settings(db=db, current_user=current_user)


# ── Public Settings (no auth) ────────────────────────────────────────

@router.get("/public", response_model=schemas.PublicSettings)
async def get_public_settings(db: Session = Depends(get_db)):
    """Returns non-sensitive settings needed by the Login page.

    This endpoint does NOT require authentication.
    """
    google_cid = _effective(db, "google_client_id")
    return schemas.PublicSettings(google_client_id=google_cid)
