import logging
from typing import List, Dict, Any
from .base import BaseIntegration
import models
from sqlalchemy import func

# Mocking the actual Google API calls for MVP reliability without service account file
# In production, use google.oauth2.service_account and googleapiclient.discovery

logger = logging.getLogger(__name__)

class GoogleWorkspaceIntegration(BaseIntegration):
    async def test_connection(self) -> bool:
        # Check if we have credentials
        if not self.config.get("client_id"):
            return False
        return True

    async def collect_evidence(self) -> List[Dict]:
        # Implementation for A.9.2.1 (User Access Provisioning)
        # Mock logic to return what would be fetched
        return [
            {
                "control_id": "A.5.16", # Identity management
                "title": "Google Workspace User List",
                "description": "List of active users in GWS",
                "content": "User list gathered via Admin SDK...",
                "status": "COMPLIANT"
            }
        ]

    async def discover_assets(self) -> List[Dict]:
        # Discover users as assets
        # In real impl, call Admin Directory API users.list()
        return [
            {
                "name": "admin@example.com",
                "type": "PEOPLE",
                "source": "google",
                "description": "Imported from Google Workspace"
            }
        ]
        
    async def sync(self) -> Dict[str, Any]:
        logger.info("Syncing Google Workspace...")
        try:
            # 1. Discover Assets
            assets = await self.discover_assets()
            added_assets = 0
            for asset_data in assets:
                # Check if exists
                exists = self.db.query(models.Asset).filter(
                    models.Asset.name == asset_data["name"],
                    models.Asset.source == "google"
                ).first()
                if not exists:
                    asset = models.Asset(
                        name=asset_data["name"],
                        type=models.AssetType.PEOPLE,
                        source="google",
                        description=asset_data["description"]
                    )
                    self.db.add(asset)
                    added_assets += 1
            
            # 2. Collect Evidence
            evidences = await self.collect_evidence()
            added_evidence = 0
            for ev in evidences:
                # Check if evidence for this control from this source already exists today
                # (to avoid duplicate evidence for same control-source pair)
                exists = self.db.query(models.Evidence).filter(
                    models.Evidence.control_id == ev["control_id"],
                    models.Evidence.integration_source == "google",
                    models.Evidence.collected_at >= func.date_trunc('day', func.now())
                ).first()

                if not exists:
                    evidence = models.Evidence(
                        title=ev["title"],
                        control_id=ev["control_id"],
                        collected_by="system",
                        integration_source="google",
                        is_automated=True,
                        url="https://admin.google.com" # Mock URL
                    )
                    # We could store content in notes or a separate field if needed
                    self.db.add(evidence)
                    added_evidence += 1

            self.db.commit()
            return {
                "status": "success",
                "assets_synced": added_assets,
                "evidence_collected": added_evidence
            }
            
        except Exception as e:
            logger.error(f"Sync failed: {e}")
            return {"status": "failed", "error": str(e)}
