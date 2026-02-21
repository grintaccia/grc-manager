"""AI Gap Insights — endpoint for intelligent gap analysis recommendations."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import Optional, List
from sqlalchemy.orm import Session

from database import get_db
import models, dependencies
from gap_insights import generate_gap_insights

router = APIRouter(tags=["AI Gap Insights"])


# ── Request/Response schemas ─────────────────────────────────────────

class GapInsightsRequest(BaseModel):
    use_ai: bool = False


class InsightItem(BaseModel):
    category: str
    priority: str
    title: str
    description: str
    action: str


class DataSummary(BaseModel):
    controls_implemented_pct: float
    evidence_coverage_pct: float
    total_risks: int
    risks_untreated: int
    documents_approved: int
    open_ncs: int
    audits_completed: int
    management_reviews: int


class GapInsightsResponse(BaseModel):
    overall_score: float
    readiness_level: str
    narrative: str
    insights: List[InsightItem]
    quick_wins: List[InsightItem]
    risk_areas: List[InsightItem]
    data_summary: DataSummary
    ai_enhanced: bool
    ai_available: bool


# ── Endpoint ─────────────────────────────────────────────────────────

@router.post("/gap-insights", response_model=GapInsightsResponse)
async def get_gap_insights(
    payload: GapInsightsRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user),
):
    """Generate intelligent gap analysis insights from real ISMS data.

    Analyzes controls, risks, documents, evidence, audits, and non-conformities
    to produce prioritized recommendations, quick wins, and risk areas.
    """
    result = await generate_gap_insights(
        db=db,
        use_ai=payload.use_ai,
    )
    return result
