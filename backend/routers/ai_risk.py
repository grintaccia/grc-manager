"""AI Risk Suggestions — endpoint for threat/vulnerability/treatment suggestions."""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional, List

import models, dependencies
from risk_suggestions import suggest_risks, is_ai_available

router = APIRouter(tags=["AI Risk Suggestions"])


# ── Request/Response schemas ─────────────────────────────────────────

class RiskSuggestionRequest(BaseModel):
    asset_type: Optional[str] = None
    risk_category: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    use_ai: bool = False


class RiskSuggestionResponse(BaseModel):
    threats: List[str]
    vulnerabilities: List[str]
    suggested_controls: List[str]
    treatment_tips: List[str]
    suggested_treatment_option: str
    ai_enhanced: bool
    ai_available: bool


# ── Endpoints ────────────────────────────────────────────────────────

@router.post("/risk-suggestions", response_model=RiskSuggestionResponse)
async def get_risk_suggestions(
    payload: RiskSuggestionRequest,
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Generate risk analysis suggestions based on asset type and context.

    Uses a built-in knowledge base of ISO 27001 threats and vulnerabilities,
    optionally enhanced by OpenAI when API key is configured.
    """
    result = await suggest_risks(
        asset_type=payload.asset_type,
        risk_category=payload.risk_category,
        title=payload.title,
        description=payload.description,
        use_ai=payload.use_ai,
    )
    return result
