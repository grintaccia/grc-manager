"""
Runtime settings — reads from DB (organization_settings) with env fallback.

This module allows the application to read configuration that can be changed
at runtime via the Settings UI, while falling back to environment variables
(config.py) for values not yet stored in the database.

Usage:
    from runtime_settings import get_setting

    api_key = get_setting("openai_api_key")          # None if not configured
    model = get_setting("openai_model", "gpt-4o-mini")  # with default
"""

from __future__ import annotations

import logging
from typing import Optional

logger = logging.getLogger(__name__)


def get_setting(key: str, default: Optional[str] = None) -> Optional[str]:
    """Read a setting from DB, fall back to env-based config, then to default.

    Priority:
      1. DB value (organization_settings table) if present and non-empty
      2. Environment-based config (config.py Settings) if the key maps to one
      3. Explicit default parameter
    """
    # 1. Try DB
    try:
        from database import SessionLocal
        from models import OrganizationSetting

        db = SessionLocal()
        try:
            row = db.query(OrganizationSetting).filter(
                OrganizationSetting.key == key
            ).first()
            if row and row.value:
                return row.value
        finally:
            db.close()
    except Exception as e:
        logger.debug(f"Could not read setting '{key}' from DB: {e}")

    # 2. Try env-based config
    _ENV_MAP = {
        "google_client_id": "GOOGLE_CLIENT_ID",
        "openai_api_key": "OPENAI_API_KEY",
        "openai_model": "OPENAI_MODEL",
        "access_token_expire_minutes": "ACCESS_TOKEN_EXPIRE_MINUTES",
    }

    env_attr = _ENV_MAP.get(key)
    if env_attr:
        try:
            from config import settings as env_settings
            val = getattr(env_settings, env_attr, None)
            if val is not None:
                return str(val)
        except Exception:
            pass

    # 3. Default
    return default


def get_setting_int(key: str, default: int = 0) -> int:
    """Convenience wrapper that returns an int."""
    val = get_setting(key, str(default))
    try:
        return int(val)  # type: ignore
    except (TypeError, ValueError):
        return default
