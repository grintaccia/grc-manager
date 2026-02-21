from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime
from database import get_db
import models, schemas, dependencies

router = APIRouter(tags=["People"])

# Endpoints
@router.get("/", response_model=List[schemas.Person])
async def list_people(
    department: Optional[str] = None,
    status: Optional[str] = "active",
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    query = db.query(models.Person)
    if department:
        query = query.filter(models.Person.department == department)
    if status:
        query = query.filter(models.Person.status == status)
    return query.all()

@router.post("/", response_model=schemas.Person)
async def create_person(
    person: schemas.PersonCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to create personnel")
        
    db_person = models.Person(**person.model_dump())
    db.add(db_person)
    db.commit()
    db.refresh(db_person)
    return db_person

@router.get("/stats", response_model=schemas.TrainingStats)
async def get_training_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    total_people = db.query(models.Person).filter(models.Person.status == "active").count()
    if total_people == 0:
        return schemas.TrainingStats(total_people=0, security_awareness_completion=0)
    
    def get_completion(campaign):
        completed = db.query(models.TrainingRecord).filter(
            models.TrainingRecord.campaign_name == campaign,
            models.TrainingRecord.status == "Completed"
        ).count()
        return (completed / total_people) * 100 if total_people > 0 else 0

    return schemas.TrainingStats(
        total_people=total_people,
        security_awareness_completion=get_completion("Security Awareness"),
    )

@router.get("/{person_id}", response_model=schemas.Person)
async def get_person(
    person_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    person = db.query(models.Person).filter(models.Person.id == person_id).first()
    if not person:
        raise HTTPException(status_code=404, detail="Person not found")
    return person

@router.put("/{person_id}", response_model=schemas.Person)
async def update_person(
    person_id: int,
    person_update: schemas.PersonUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    db_person = db.query(models.Person).filter(models.Person.id == person_id).first()
    if not db_person:
        raise HTTPException(status_code=404, detail="Person not found")
        
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to update personnel")

    update_data = person_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_person, key, value)
    
    db.commit()
    db.refresh(db_person)
    return db_person

@router.delete("/{person_id}")
async def delete_person(
    person_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to delete personnel")

    db_person = db.query(models.Person).filter(models.Person.id == person_id).first()
    if not db_person:
        raise HTTPException(status_code=404, detail="Person not found")

    # Delete associated training records first (no cascade on FK)
    db.query(models.TrainingRecord).filter(models.TrainingRecord.person_id == person_id).delete()
    db.delete(db_person)
    db.commit()
    return {"message": "Person deleted successfully"}

@router.post("/training/assign")
async def assign_training(
    campaign_name: str,
    person_ids: List[int],
    due_date: Optional[datetime] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(dependencies.get_current_user)
):
    if current_user.role == models.Role.VIEWER:
        raise HTTPException(status_code=403, detail="Not authorized to assign training")

    for pid in person_ids:
        # Check if record already exists
        exists = db.query(models.TrainingRecord).filter(
            models.TrainingRecord.person_id == pid,
            models.TrainingRecord.campaign_name == campaign_name
        ).first()
        if not exists:
            record = models.TrainingRecord(
                person_id=pid,
                campaign_name=campaign_name,
                status="Assigned",
                due_date=due_date
            )
            db.add(record)
    db.commit()
    return {"message": f"Training '{campaign_name}' assigned to {len(person_ids)} people"}
