import logging
from typing import List, Dict, Any
from .base import BaseIntegration
import models
from sqlalchemy import func

logger = logging.getLogger(__name__)

class GitHubIntegration(BaseIntegration):
    async def test_connection(self) -> bool:
        if not self.config.get("api_token"):
            return False
        return True

    async def collect_evidence(self) -> List[Dict]:
        # Implementation for Secure Coding & Code Review
        return [
            {
                "control_id": "A.8.28", # Secure coding
                "title": "GitHub Branch Protection Rules",
                "description": "Rules for main branch in 'grc-platform' repo",
                "status": "COMPLIANT"
            },
            {
                "control_id": "A.8.11", # Data masking
                "title": "GitHub Secret Scanning Evidence",
                "description": "Secret scanning results for organization",
                "status": "COMPLIANT"
            }
        ]

    async def discover_assets(self) -> List[Dict]:
        return [
            {
                "name": "grc-platform",
                "type": "SOFTWARE",
                "source": "github",
                "description": "Main application repository"
            },
            {
                "name": "infrastructure-as-code",
                "type": "SOFTWARE",
                "source": "github",
                "description": "Terraform configuration repository"
            }
        ]
        
    async def sync(self) -> Dict[str, Any]:
        logger.info("Syncing GitHub...")
        try:
            # 1. Discover Assets
            assets = await self.discover_assets()
            added_assets = 0
            for asset_data in assets:
                exists = self.db.query(models.Asset).filter(
                    models.Asset.name == asset_data["name"],
                    models.Asset.source == "github"
                ).first()
                if not exists:
                    asset = models.Asset(
                        name=asset_data["name"],
                        type=models.AssetType(asset_data["type"]),
                        source="github",
                        description=asset_data["description"]
                    )
                    self.db.add(asset)
                    added_assets += 1
            
            # 2. Collect Evidence
            evidences = await self.collect_evidence()
            added_evidence = 0
            for ev in evidences:
                exists = self.db.query(models.Evidence).filter(
                    models.Evidence.control_id == ev["control_id"],
                    models.Evidence.integration_source == "github",
                    models.Evidence.collected_at >= func.date_trunc('day', func.now())
                ).first()

                if not exists:
                    evidence = models.Evidence(
                        title=ev["title"],
                        control_id=ev["control_id"],
                        collected_by="system",
                        integration_source="github",
                        is_automated=True,
                        url="https://github.com/settings/security"
                    )
                    self.db.add(evidence)
                    added_evidence += 1

            self.db.commit()
            return {
                "status": "success",
                "assets_synced": added_assets,
                "evidence_collected": added_evidence
            }
            
        except Exception as e:
            logger.exception("GitHub Sync failed")
            return {"status": "failed", "error": str(e)}
