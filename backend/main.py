from contextlib import asynccontextmanager
import json
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import settings
from routers import auth, dashboard, controls, risks, integrations, assets, evidence, people, vendors, documents, soa, risk_categories, risk_owners, audits, non_conformities, activity, management_reviews, notifications, reports, gap_assessments, timeline, onboarding, csv_import, ai_drafter, ai_risk, ai_insights, incidents, training, bcp, backup, users
from routers import certification_guide
from routers import settings as settings_router
import os

from init_db import init_db

logger = logging.getLogger(__name__)


def _load_cors_origins() -> list[str]:
    """Load CORS origins from environment + DB, fall back to defaults."""
    defaults = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://localhost",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]

    # Auto-add origins from APP_DOMAIN if set (production)
    app_domain = os.getenv("APP_DOMAIN", "").strip()
    if app_domain:
        defaults += [f"https://{app_domain}", f"http://{app_domain}"]
        logger.info(f"CORS: added origins for APP_DOMAIN={app_domain}")

    try:
        from database import SessionLocal
        from models import OrganizationSetting

        db = SessionLocal()
        try:
            row = db.query(OrganizationSetting).filter(
                OrganizationSetting.key == "cors_origins"
            ).first()
            if row and row.value:
                custom = json.loads(row.value)
                # Merge: custom origins + defaults (deduplicated)
                merged = list(dict.fromkeys(custom + defaults))
                logger.info(f"CORS origins loaded from DB: {merged}")
                return merged
        finally:
            db.close()
    except Exception as e:
        logger.debug(f"Could not load CORS from DB (first run?): {e}")

    return defaults

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    init_db()
    if not os.path.exists("uploads"):
        os.makedirs("uploads")
    yield
    # Shutdown (nothing to clean up)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="API for ISO 27001 GRC Platform",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)

# CORS Middleware
origins = _load_cors_origins()

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api/dashboard")
app.include_router(controls.router, prefix="/api/controls")
app.include_router(risks.router, prefix="/api/risks")
app.include_router(integrations.router, prefix="/api/integrations")
app.include_router(assets.router, prefix="/api/assets")
app.include_router(evidence.router, prefix="/api") # endpoints like /api/controls/{id}/evidence
app.include_router(people.router, prefix="/api/people")
app.include_router(vendors.router, prefix="/api/vendors")
app.include_router(documents.router, prefix="/api/documents")
app.include_router(soa.router, prefix="/api/soa")
app.include_router(risk_categories.router, prefix="/api/risk-categories")
app.include_router(risk_owners.router, prefix="/api/risk-owners")
app.include_router(audits.router, prefix="/api/audits")
app.include_router(non_conformities.router, prefix="/api/non-conformities")
app.include_router(activity.router, prefix="/api/activity")
app.include_router(management_reviews.router, prefix="/api/management-reviews")
app.include_router(notifications.router, prefix="/api/notifications")
app.include_router(reports.router, prefix="/api/reports")
app.include_router(gap_assessments.router, prefix="/api/gap-assessments")
app.include_router(timeline.router, prefix="/api/timeline")
app.include_router(onboarding.router, prefix="/api/onboarding")
app.include_router(csv_import.router, prefix="/api/import")
app.include_router(ai_drafter.router, prefix="/api/ai")
app.include_router(ai_risk.router, prefix="/api/ai")
app.include_router(ai_insights.router, prefix="/api/ai")
app.include_router(incidents.router, prefix="/api/incidents")
app.include_router(training.router, prefix="/api/training")
app.include_router(bcp.router, prefix="/api/bcp")
app.include_router(backup.router, prefix="/api/backup")
app.include_router(users.router, prefix="/api/users")
app.include_router(settings_router.router, prefix="/api/settings")
app.include_router(certification_guide.router, prefix="/api/certification-guide")

@app.get("/")
async def health_check():
    return {"status": "healthy", "service": "GRC Platform Backend"}
