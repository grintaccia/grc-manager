from sqlalchemy.orm import Session
from database import SessionLocal
import models
from datetime import datetime, timedelta

def seed_people():
    db = SessionLocal()
    try:
        # Check if people already exist
        if db.query(models.Person).count() > 0:
            print("People already seeded.")
            return

        people_data = [
            {
                "email": "m.rossi@company.com",
                "full_name": "Mario Rossi",
                "department": "IT Operations",
                "job_title": "System Administrator",
                "is_privileged": True,
                "status": "active"
            },
            {
                "email": "l.bianchi@company.com",
                "full_name": "Laura Bianchi",
                "department": "Engineering",
                "job_title": "Software Engineer",
                "is_privileged": False,
                "status": "active"
            },
            {
                "email": "g.verdi@company.com",
                "full_name": "Giulia Verdi",
                "department": "HR",
                "job_title": "HR Manager",
                "is_privileged": False,
                "status": "active"
            },
            {
                "email": "a.neri@company.com",
                "full_name": "Andrea Neri",
                "department": "Finance",
                "job_title": "CFO",
                "is_privileged": True,
                "status": "active"
            }
        ]

        db_people = []
        for p in people_data:
            person = models.Person(**p)
            db.add(person)
            db_people.append(person)
        
        db.commit()
        
        # Seed Training Records
        campaigns = ["Security Awareness"]
        for person in db_people:
            # Randomly assign and complete some trainings
            for idx, campaign in enumerate(campaigns):
                status = "Completed" if (person.id + idx) % 2 == 0 else "Assigned"
                completed_at = datetime.now() - timedelta(days=10) if status == "Completed" else None
                record = models.TrainingRecord(
                    person_id=person.id,
                    campaign_name=campaign,
                    status=status,
                    completed_at=completed_at,
                    due_date=datetime.now() + timedelta(days=20)
                )
                db.add(record)
        
        db.commit()
        print("Successfully seeded people and training records.")

    finally:
        db.close()

if __name__ == "__main__":
    seed_people()
