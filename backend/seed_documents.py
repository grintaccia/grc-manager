from sqlalchemy.orm import Session
from database import SessionLocal
import models
from datetime import datetime, timedelta

def seed_documents():
    db = SessionLocal()
    try:
        # Check if documents already exist
        if db.query(models.Document).count() > 0:
            print("Documents already seeded.")
            return

        documents_data = [
            {
                "code": "POL-001",
                "title": "Information Security Policy",
                "type": "Policy",
                "status": models.DocumentStatus.APPROVED,
                "version": "1.0",
                "google_drive_url": "https://docs.google.com/document/d/example1",
                "next_review_date": datetime.now() + timedelta(days=365),
                "description": "High-level management objectives for information security."
            },
            {
                "code": "POL-002",
                "title": "Access Control Policy",
                "type": "Policy",
                "status": models.DocumentStatus.APPROVED,
                "version": "1.2",
                "google_drive_url": "https://docs.google.com/document/d/example2",
                "next_review_date": datetime.now() + timedelta(days=10), # Review due soon!
                "description": "Requirements for access to organizational assets."
            },
            {
                "code": "PROC-001",
                "title": "Incident Response Procedure",
                "type": "Procedure",
                "status": models.DocumentStatus.DRAFT,
                "version": "0.1",
                "google_drive_url": "https://docs.google.com/document/d/example3",
                "next_review_date": datetime.now() + timedelta(days=90),
                "description": "Steps to take in case of a security incident."
            },
            {
                "code": "POL-003",
                "title": "Mobile Device Policy",
                "type": "Policy",
                "status": models.DocumentStatus.REVIEW,
                "version": "1.0",
                "google_drive_url": "https://docs.google.com/document/d/example4",
                "next_review_date": datetime.now() + timedelta(days=45),
                "description": "Guidelines for professional use of mobile devices."
            }
        ]

        for d in documents_data:
            doc = models.Document(**d)
            db.add(doc)
        
        db.commit()
        print("Successfully seeded document records.")

    finally:
        db.close()

if __name__ == "__main__":
    seed_documents()
