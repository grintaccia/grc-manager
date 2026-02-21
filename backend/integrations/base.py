from abc import ABC, abstractmethod
from typing import List, Dict, Any
from sqlalchemy.orm import Session

class BaseIntegration(ABC):
    def __init__(self, db: Session, config: Dict[str, Any]):
        self.db = db
        self.config = config

    @abstractmethod
    async def test_connection(self) -> bool:
        """Verify API credentials work"""
        pass
        
    @abstractmethod
    async def collect_evidence(self) -> List[Dict]:
        """Collect evidence for controls"""
        pass
        
    @abstractmethod
    async def discover_assets(self) -> List[Dict]:
        """Discover assets from this system"""
        pass
        
    @abstractmethod
    async def sync(self) -> Dict[str, Any]:
        """Run full sync"""
        pass
