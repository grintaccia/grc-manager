from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models, schemas, dependencies
from integrations.google_workspace import GoogleWorkspaceIntegration
from integrations.github import GitHubIntegration
from sqlalchemy import func

router = APIRouter(tags=["Integrations"])

@router.get("/")
async def list_integrations(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    return db.query(models.Integration).all()

@router.post("/{provider}/sync")
async def sync_integration(
    provider: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_admin_user)
):
    integration = db.query(models.Integration).filter(models.Integration.provider == provider).first()
    if not integration:
        # Auto-create if not exists for MVP demo
        integration = models.Integration(provider=provider, status="not_configured", config={})
        db.add(integration)
        db.commit()

    if provider == "google":
        # In real world, pass actual config from DB
        client = GoogleWorkspaceIntegration(db, config=integration.config or {"client_id": "mock"})
        result = await client.sync()
        
        integration.last_sync_at = func.now()
        integration.status = "healthy" if result["status"] == "success" else "failed"
        if result.get("error"):
            integration.error_message = result["error"]
        
        db.commit()
        return result
    
    if provider == "github":
        client = GitHubIntegration(db, config=integration.config or {"api_token": "mock"})
        result = await client.sync()
        
        integration.last_sync_at = func.now()
        integration.status = "healthy" if result["status"] == "success" else "failed"
        if result.get("error"):
            integration.error_message = result["error"]
        
        db.commit()
        return result
    
    raise HTTPException(status_code=400, detail="Provider not supported")
