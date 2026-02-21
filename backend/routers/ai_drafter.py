"""
AI Drafter router — policy generation endpoints.

GET  /api/ai/templates       — list available policy templates
POST /api/ai/generate        — generate a policy draft
GET  /api/ai/status          — check if AI (OpenAI) is available
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional

import models
import dependencies
from policy_templates import list_templates, get_template
from ai_service import generate_policy, _is_ai_available

router = APIRouter(tags=["AI Drafter"])


# ── Schemas ──────────────────────────────────────────────────────────

class GenerateRequest(BaseModel):
    template_id: str
    context: dict[str, str] = {}
    use_ai: bool = False


class GenerateResponse(BaseModel):
    title: str
    content: str
    iso_ref: str
    doc_type: str
    related_controls: list[str]
    ai_enhanced: bool
    ai_available: bool


class AIStatusResponse(BaseModel):
    ai_available: bool
    model: str


class TemplateSummary(BaseModel):
    id: str
    title: str
    description: str
    iso_ref: str
    doc_type: str
    related_controls: list[str]
    placeholders: list[str]


# ── Endpoints ────────────────────────────────────────────────────────

@router.get("/status", response_model=AIStatusResponse)
async def ai_status(
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Check whether OpenAI integration is configured."""
    from runtime_settings import get_setting
    return AIStatusResponse(
        ai_available=_is_ai_available(),
        model=get_setting("openai_model", "gpt-4o-mini"),
    )


@router.get("/templates", response_model=list[TemplateSummary])
async def get_templates(
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """List all available policy/procedure templates."""
    return list_templates()


@router.post("/generate", response_model=GenerateResponse)
async def generate(
    req: GenerateRequest,
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Generate a policy/procedure draft from a template.

    - Without `use_ai`: returns the smart-template version (always works)
    - With `use_ai=true`: enhances via OpenAI if API key is configured
    """
    template = get_template(req.template_id)
    if template is None:
        raise HTTPException(status_code=404, detail=f"Template '{req.template_id}' not found")

    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to generate policies")

    try:
        result = await generate_policy(
            template_id=req.template_id,
            context=req.context,
            use_ai=req.use_ai,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return GenerateResponse(**result)
