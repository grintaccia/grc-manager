from sqlalchemy.orm import Session
from database import SessionLocal
import models
from datetime import datetime, timedelta

def seed_vendors():
    db = SessionLocal()
    try:
        # Check if vendors already exist
        if db.query(models.Vendor).count() > 0:
            print("Vendors already seeded.")
            return

        vendors_data = [
            {
                "name": "Amazon Web Services",
                "contact_name": "Cloud Support",
                "contact_email": "support@aws.amazon.com",
                "criticality": "Critical",
                "status": "Active",
                "contract_start": datetime.now() - timedelta(days=300),
                "contract_end": datetime.now() + timedelta(days=65),
                "description": "Cloud infrastructure provider for all production services."
            },
            {
                "name": "Google Workspace",
                "contact_name": "Enterprise Support",
                "contact_email": "admin@google.com",
                "criticality": "High",
                "status": "Active",
                "contract_start": datetime.now() - timedelta(days=500),
                "contract_end": datetime.now() + timedelta(days=15), # Expiring soon!
                "description": "Email, collaboration, and document management platform."
            },
            {
                "name": "GitHub Inc.",
                "contact_name": "Sales Team",
                "contact_email": "sales@github.com",
                "criticality": "High",
                "status": "Active",
                "contract_start": datetime.now() - timedelta(days=200),
                "contract_end": datetime.now() + timedelta(days=165),
                "description": "Source code hosting and CI/CD pipelines."
            },
            {
                "name": "Local Cleaning Service",
                "contact_name": "John Doe",
                "contact_email": "john@cleaningservice.com",
                "criticality": "Low",
                "status": "Active",
                "contract_start": datetime.now() - timedelta(days=100),
                "contract_end": datetime.now() + timedelta(days=265),
                "description": "Office cleaning and maintenance."
            }
        ]

        for v in vendors_data:
            vendor = models.Vendor(**v)
            db.add(vendor)
        
        db.commit()
        print("Successfully seeded vendor records.")

    finally:
        db.close()

if __name__ == "__main__":
    seed_vendors()
