import logging
import sys
from sqlalchemy.orm import Session
from sqlalchemy import text
from database import engine, SessionLocal, Base
from models import Control, ControlStatus, User, Role, ComplianceMilestone, ControlGuidance, GuidanceDifficulty
from seed_data import ISO_27001_CONTROLS
from seed_guidance import CONTROL_GUIDANCE
from passlib.context import CryptContext

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def init_db():
    logger.info("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    
    # Safe migration: Add risk_level column if it doesn't exist
    with engine.connect() as conn:
        try:
            # PG specific: check if column exists first or use ALTER TABLE ... ADD COLUMN IF NOT EXISTS
            conn.execute(text("ALTER TABLE risks ADD COLUMN IF NOT EXISTS risk_level INTEGER"))
            
            # Document migrations
            conn.execute(text("ALTER TABLE documents ADD COLUMN IF NOT EXISTS description TEXT"))
            conn.commit()
        except Exception as e:
            logger.warning(f"Migration notice: {e}")
            
    db = SessionLocal()
    try:
        # Seed Controls
        logger.info("Seeding ISO 27001 Controls...")
        existing_controls = db.query(Control).count()
        if existing_controls == 0:
            for control_data in ISO_27001_CONTROLS:
                control = Control(**control_data)
                db.add(control)
            db.commit()
            logger.info(f"Seeded {len(ISO_27001_CONTROLS)} controls.")
        else:
            logger.info("Controls already seeded.")
            
        # Seed Admin User
        logger.info("Seeding Admin User...")
        admin_email = "admin@example.com"
        existing_admin = db.query(User).filter(User.email == admin_email).first()
        if not existing_admin:
            admin_user = User(
                email=admin_email,
                full_name="System Admin",
                role=Role.ADMIN,
                hashed_password=pwd_context.hash("admin123"),
                source="local"
            )
            db.add(admin_user)
            db.commit()
            logger.info(f"Seeded admin user: {admin_email} / admin123")
        else:
            logger.info("Admin user already exists.")

        # Seed Compliance Milestones
        logger.info("Seeding Compliance Milestones...")
        existing_milestones = db.query(ComplianceMilestone).count()
        if existing_milestones == 0:
            MILESTONES = [
                (1, "Project Kickoff", "Define ISMS scope, objectives, and get management commitment", None),
                (2, "Asset Inventory", "Identify and classify all information assets", "assets"),
                (3, "Risk Assessment", "Identify, analyze, and evaluate information security risks", "risks"),
                (4, "Risk Treatment", "Select controls and create risk treatment plans", "risk_treatment"),
                (5, "Statement of Applicability", "Complete SoA for all 93 Annex A controls", "soa"),
                (6, "Controls Implementation", "Implement selected Annex A controls", "controls"),
                (7, "Documentation", "Create required ISMS policies and procedures", "documents"),
                (8, "Training & Awareness", "Security awareness training for all staff", "training"),
                (9, "Evidence Collection", "Collect and organize evidence of control effectiveness", "evidence"),
                (10, "Internal Audit", "Conduct internal ISMS audit (ISO 27001 clause 9.2)", "audits"),
                (11, "Management Review", "Top management review of ISMS (ISO 27001 clause 9.3)", "management_reviews"),
                (12, "Corrective Actions", "Address all non-conformities from internal audit", "non_conformities"),
                (13, "Stage 1 Audit", "Documentation review by certification body", None),
                (14, "Stage 2 Audit & Certification", "On-site audit by certification body — ISO 27001 certificate issued", None),
            ]
            for order, title, desc, auto_src in MILESTONES:
                db.add(ComplianceMilestone(
                    phase_order=order, title=title, description=desc, auto_source=auto_src
                ))
            db.commit()
            logger.info(f"Seeded {len(MILESTONES)} compliance milestones.")
        else:
            logger.info("Compliance milestones already seeded.")

        # Seed Control Guidance
        logger.info("Seeding Control Guidance...")
        existing_guidance = db.query(ControlGuidance).count()
        if existing_guidance == 0:
            for g in CONTROL_GUIDANCE:
                db.add(ControlGuidance(
                    control_id=g["control_id"],
                    summary=g["summary"],
                    implementation_steps=g["implementation_steps"],
                    evidence_examples=g["evidence_examples"],
                    tips=g.get("tips"),
                    difficulty=GuidanceDifficulty(g["difficulty"]),
                    estimated_effort=g["estimated_effort"],
                ))
            db.commit()
            logger.info(f"Seeded guidance for {len(CONTROL_GUIDANCE)} controls.")
        else:
            logger.info("Control guidance already seeded.")
            
    except Exception as e:
        logger.error(f"Error initializing database: {e}")
        raise e
    finally:
        db.close()

if __name__ == "__main__":
    logger.info("Starting initialization...")
    init_db()
    logger.info("Initialization complete.")
