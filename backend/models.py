from sqlalchemy import Column, Integer, String, Boolean, ForeignKey, DateTime, Enum, Text, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base
import enum

# Enums
class RiskStatus(str, enum.Enum):
    UNPLANNED = "UNPLANNED"
    PLANNED = "PLANNED"
    IN_PROGRESS = "IN_PROGRESS"
    ACCEPTED = "ACCEPTED"
    IMPLEMENTED = "IMPLEMENTED"

class TreatmentOption(str, enum.Enum):
    TBD = "TBD"
    MITIGATE = "MITIGATE"
    TRANSFER_SHARE = "TRANSFER_SHARE"
    ACCEPT = "ACCEPT"
    AVOID = "AVOID"

class ControlStatus(str, enum.Enum):
    NOT_STARTED = "NOT_STARTED"
    PLANNED = "PLANNED"
    IN_PROGRESS = "IN_PROGRESS"
    IMPLEMENTED = "IMPLEMENTED"
    TESTED = "TESTED"
    VERIFIED = "VERIFIED"

class DocumentStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    REVIEW = "REVIEW"
    APPROVED = "APPROVED"
    PUBLISHED = "PUBLISHED"
    ARCHIVED = "ARCHIVED"

class AssetType(str, enum.Enum):
    DATA = "DATA"
    HARDWARE = "HARDWARE"
    SOFTWARE = "SOFTWARE"
    PEOPLE = "PEOPLE"
    SERVICE = "SERVICE"
    VENDOR = "VENDOR"
    LOCATION = "LOCATION"

class Role(str, enum.Enum):
    ADMIN = "ADMIN"
    CONTRIBUTOR = "CONTRIBUTOR"
    VIEWER = "VIEWER"

class GuidanceDifficulty(str, enum.Enum):
    EASY = "EASY"
    MEDIUM = "MEDIUM"
    HARD = "HARD"

class AuditStatus(str, enum.Enum):
    PLANNED = "PLANNED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    CLOSED = "CLOSED"

class AuditType(str, enum.Enum):
    INTERNAL = "INTERNAL"
    EXTERNAL = "EXTERNAL"

class FindingType(str, enum.Enum):
    OBSERVATION = "OBSERVATION"
    MINOR_NC = "MINOR_NC"
    MAJOR_NC = "MAJOR_NC"
    OPPORTUNITY = "OPPORTUNITY"

class FindingStatus(str, enum.Enum):
    OPEN = "OPEN"
    IN_PROGRESS = "IN_PROGRESS"
    CLOSED = "CLOSED"

class NCStatus(str, enum.Enum):
    OPEN = "OPEN"
    INVESTIGATION = "INVESTIGATION"
    ACTION_PLANNED = "ACTION_PLANNED"
    ACTION_IMPLEMENTED = "ACTION_IMPLEMENTED"
    VERIFIED = "VERIFIED"
    CLOSED = "CLOSED"

class NCSeverity(str, enum.Enum):
    MINOR = "MINOR"
    MAJOR = "MAJOR"

class ReviewStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    COMPLETED = "COMPLETED"

class AssessmentStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    COMPLETED = "COMPLETED"

class MilestoneStatus(str, enum.Enum):
    NOT_STARTED = "NOT_STARTED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    SKIPPED = "SKIPPED"

class IncidentSeverity(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class IncidentStatus(str, enum.Enum):
    REPORTED = "REPORTED"
    INVESTIGATING = "INVESTIGATING"
    CONTAINED = "CONTAINED"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"

class IncidentCategory(str, enum.Enum):
    DATA_BREACH = "DATA_BREACH"
    MALWARE = "MALWARE"
    UNAUTHORIZED_ACCESS = "UNAUTHORIZED_ACCESS"
    PHYSICAL = "PHYSICAL"
    SERVICE_DISRUPTION = "SERVICE_DISRUPTION"
    SOCIAL_ENGINEERING = "SOCIAL_ENGINEERING"
    POLICY_VIOLATION = "POLICY_VIOLATION"
    OTHER = "OTHER"

class BCPCategory(str, enum.Enum):
    NATURAL_DISASTER = "NATURAL_DISASTER"
    CYBER_ATTACK = "CYBER_ATTACK"
    INFRASTRUCTURE_FAILURE = "INFRASTRUCTURE_FAILURE"
    HUMAN_ERROR = "HUMAN_ERROR"
    SUPPLY_CHAIN = "SUPPLY_CHAIN"
    PANDEMIC = "PANDEMIC"
    OTHER = "OTHER"

class BCPPriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"

class BCPStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    APPROVED = "APPROVED"
    TESTED = "TESTED"
    NEEDS_REVIEW = "NEEDS_REVIEW"

class BCPTestResult(str, enum.Enum):
    PASSED = "PASSED"
    PARTIAL = "PARTIAL"
    FAILED = "FAILED"

# Models

class Asset(Base):
    __tablename__ = "assets"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    type = Column(Enum(AssetType))
    description = Column(Text, nullable=True)
    confidentiality = Column(Integer, default=1) # 1-5
    integrity = Column(Integer, default=1) # 1-5
    availability = Column(Integer, default=1) # 1-5
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True) # If linking to internal user
    external_id = Column(String, nullable=True) # ID from integration source
    source = Column(String, nullable=True) # e.g. "aws", "google"
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    risks = relationship("Risk", back_populates="asset")

class Control(Base):
    __tablename__ = "controls"

    id = Column(String, primary_key=True, index=True)   # e.g. "A.5.1"
    title = Column(String)
    domain = Column(String)              # Organizational, People, Physical, Technological
    objective = Column(Text, nullable=True)
    description = Column(Text, nullable=True)
    guidance = Column(Text, nullable=True)
    status = Column(Enum(ControlStatus), default=ControlStatus.NOT_STARTED)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    evidence = relationship("Evidence", back_populates="control")
    soa_entry = relationship("SoAEntry", back_populates="control", uselist=False)

class OrganizationSetting(Base):
    """Key-value store for org-wide settings (onboarding data, scope, etc.)."""
    __tablename__ = "organization_settings"

    key = Column(String, primary_key=True)          # e.g. "org_name", "onboarding_completed"
    value = Column(Text, nullable=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now(), server_default=func.now())

class ComplianceMilestone(Base):
    __tablename__ = "compliance_milestones"

    id = Column(Integer, primary_key=True, index=True)
    phase_order = Column(Integer, nullable=False)           # 1-14, controls display order
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    status = Column(Enum(MilestoneStatus), default=MilestoneStatus.NOT_STARTED)
    target_date = Column(DateTime(timezone=True), nullable=True)
    completed_date = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)
    auto_source = Column(String, nullable=True)             # key for auto-progress calc (e.g. "assets", "risks")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class ControlGuidance(Base):
    """Practical implementation guidance for each ISO 27001 Annex A control."""
    __tablename__ = "control_guidance"

    id = Column(Integer, primary_key=True, index=True)
    control_id = Column(String, ForeignKey("controls.id"), unique=True, nullable=False)
    summary = Column(Text, nullable=False)                # Plain-language 1-2 sentence explanation
    implementation_steps = Column(JSON, nullable=False)    # Array of step strings
    evidence_examples = Column(JSON, nullable=False)       # Array of evidence type strings
    tips = Column(JSON, nullable=True)                     # Array of practical tips
    difficulty = Column(Enum(GuidanceDifficulty), nullable=False)
    estimated_effort = Column(String, nullable=False)      # e.g. "1-2 hours", "2-3 days"
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    control = relationship("Control", backref="guidance_detail")

class RiskCategory(Base):
    __tablename__ = "risk_categories"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    risks = relationship("Risk", back_populates="category")

class RiskOwner(Base):
    __tablename__ = "risk_owners"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    risks = relationship("Risk", back_populates="risk_owner")

class Risk(Base):
    __tablename__ = "risks"
    
    id = Column(Integer, primary_key=True, index=True)
    risk_id = Column(String, unique=True, index=True)  # Auto-generated: RISK-001
    title = Column(String)
    description = Column(Text)
    asset_id = Column(Integer, ForeignKey("assets.id"))
    risk_category_id = Column(Integer, ForeignKey("risk_categories.id"), nullable=True)
    
    # Threat & Vulnerability Analysis
    threat = Column(Text, nullable=True)
    vulnerability = Column(Text, nullable=True)
    
    # Current Risk Assessment
    likelihood = Column(Integer)  # 1-5
    impact = Column(Integer)  # 1-5
    risk_level = Column(Integer)  # Calculated: likelihood * impact
    
    # Treatment
    treatment_option = Column(Enum(TreatmentOption), default=TreatmentOption.TBD)
    controls_annex_a = Column(JSON, default=list, nullable=True)  # List of control IDs
    controls_to_implement = Column(Text, nullable=True)
    treatment_plan = Column(Text, nullable=True)  # Legacy field, kept for compatibility
    
    # Residual Risk (Target after treatment)
    residual_likelihood = Column(Integer, nullable=True)  # 1-5
    residual_impact = Column(Integer, nullable=True)  # 1-5
    residual_risk = Column(Integer, nullable=True)  # Calculated
    
    # Ownership & Status
    status = Column(Enum(RiskStatus), default=RiskStatus.UNPLANNED)
    risk_owner_id = Column(Integer, ForeignKey("risk_owners.id"), nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # Legacy field
    
    # Review Cycle
    next_review_date = Column(DateTime(timezone=True), nullable=True)
    last_reviewed_at = Column(DateTime(timezone=True), nullable=True)
    last_reviewed_by = Column(String, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    asset = relationship("Asset", back_populates="risks")
    category = relationship("RiskCategory", back_populates="risks")
    risk_owner = relationship("RiskOwner", back_populates="risks")

class Evidence(Base):
    __tablename__ = "evidence"
    
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String)
    file_path = Column(String, nullable=True) # Local path or URL
    url = Column(String, nullable=True) # External link
    control_id = Column(String, ForeignKey("controls.id"))
    collected_by = Column(String, default="system") # "system" or user id
    integration_source = Column(String, nullable=True)
    collected_at = Column(DateTime(timezone=True), server_default=func.now())
    valid_until = Column(DateTime(timezone=True), nullable=True)  # Evidence expiry date
    is_automated = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)  # Free-text description / explanation
    
    control = relationship("Control", back_populates="evidence")

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    full_name = Column(String)
    role = Column(Enum(Role), default=Role.VIEWER)
    is_active = Column(Boolean, default=True)
    hashed_password = Column(String, nullable=True) # For local admin
    source = Column(String, default="local") # "local" or "google"
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Person(Base):
    __tablename__ = "people"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    full_name = Column(String)
    department = Column(String, nullable=True)
    job_title = Column(String, nullable=True)
    manager_email = Column(String, nullable=True)
    mfa_enabled = Column(Boolean, default=False)
    is_privileged = Column(Boolean, default=False)
    status = Column(String, default="active")
    last_login = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    training_records = relationship("TrainingRecord", back_populates="person")

class Vendor(Base):
    __tablename__ = "vendors"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    contact_name = Column(String, nullable=True)
    contact_email = Column(String, nullable=True)
    criticality = Column(String) # Low, Medium, High, Critical
    status = Column(String) # Active, Inactive
    contract_start = Column(DateTime(timezone=True), nullable=True)
    contract_end = Column(DateTime(timezone=True), nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class TrainingRecord(Base):
    __tablename__ = "training_records"
    
    id = Column(Integer, primary_key=True, index=True)
    person_id = Column(Integer, ForeignKey("people.id"))
    campaign_name = Column(String)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    status = Column(String) # Assigned, Completed, Overdue
    due_date = Column(DateTime(timezone=True), nullable=True)
    
    person = relationship("Person", back_populates="training_records")

class Document(Base):
    __tablename__ = "documents"
    
    id = Column(Integer, primary_key=True, index=True)
    code = Column(String, index=True) # e.g. POL-001
    title = Column(String)
    type = Column(String) # Policy, Procedure
    status = Column(Enum(DocumentStatus), default=DocumentStatus.DRAFT)
    version = Column(String, default="1.0")
    google_drive_url = Column(String, nullable=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    reviewer_email = Column(String, nullable=True)          # Assigned reviewer
    reviewed_at = Column(DateTime(timezone=True), nullable=True)  # When approved
    reviewed_by = Column(String, nullable=True)              # Who approved (email)
    next_review_date = Column(DateTime(timezone=True), nullable=True)
    description = Column(Text, nullable=True)
    control_ids = Column(JSON, default=list, nullable=True)  # List of linked Annex A control IDs
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class SoAEntry(Base):
    __tablename__ = "soa_entries"
    
    id = Column(Integer, primary_key=True, index=True)
    control_id = Column(String, ForeignKey("controls.id"), unique=True)
    is_applicable = Column(Boolean, default=True)
    justification = Column(Text, nullable=True) # Why it is/isn't applicable
    implementation_details = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    control = relationship("Control", back_populates="soa_entry")

class Integration(Base):
    __tablename__ = "integrations"
    
    id = Column(Integer, primary_key=True, index=True)
    provider = Column(String, unique=True) # google, gitlab, aws, ovh
    status = Column(String) # healthy, failed, not_configured
    config = Column(JSON, nullable=True) # Stores non-sensitive config
    last_sync_at = Column(DateTime(timezone=True), nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class Audit(Base):
    __tablename__ = "audits"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    audit_type = Column(Enum(AuditType), default=AuditType.INTERNAL)
    status = Column(Enum(AuditStatus), default=AuditStatus.PLANNED)
    scope = Column(Text, nullable=True)
    lead_auditor = Column(String, nullable=True)
    objectives = Column(Text, nullable=True)
    planned_start = Column(DateTime(timezone=True), nullable=True)
    planned_end = Column(DateTime(timezone=True), nullable=True)
    actual_start = Column(DateTime(timezone=True), nullable=True)
    actual_end = Column(DateTime(timezone=True), nullable=True)
    conclusion = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    findings = relationship("AuditFinding", back_populates="audit", cascade="all, delete-orphan")

class AuditFinding(Base):
    __tablename__ = "audit_findings"

    id = Column(Integer, primary_key=True, index=True)
    audit_id = Column(Integer, ForeignKey("audits.id"), nullable=False)
    control_id = Column(String, ForeignKey("controls.id"), nullable=True)
    finding_type = Column(Enum(FindingType), default=FindingType.OBSERVATION)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    evidence_ref = Column(Text, nullable=True)  # Reference to supporting evidence
    status = Column(Enum(FindingStatus), default=FindingStatus.OPEN)
    due_date = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    audit = relationship("Audit", back_populates="findings")
    control = relationship("Control")
    non_conformity = relationship("NonConformity", back_populates="finding", uselist=False)

class NonConformity(Base):
    __tablename__ = "non_conformities"

    id = Column(Integer, primary_key=True, index=True)
    nc_number = Column(String, unique=True, index=True)  # Auto-generated: NC-001
    finding_id = Column(Integer, ForeignKey("audit_findings.id"), nullable=True)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    severity = Column(Enum(NCSeverity), default=NCSeverity.MINOR)
    root_cause = Column(Text, nullable=True)
    corrective_action = Column(Text, nullable=True)
    preventive_action = Column(Text, nullable=True)
    status = Column(Enum(NCStatus), default=NCStatus.OPEN)
    responsible = Column(String, nullable=True)
    due_date = Column(DateTime(timezone=True), nullable=True)
    closed_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    finding = relationship("AuditFinding", back_populates="non_conformity")

class ActivityLog(Base):
    __tablename__ = "activity_log"

    id = Column(Integer, primary_key=True, index=True)
    action = Column(String, nullable=False)        # created, updated, deleted
    entity_type = Column(String, nullable=False)    # audit, finding, non_conformity, risk, control, etc.
    entity_id = Column(String, nullable=False)      # String to handle both int and string IDs
    entity_title = Column(String, nullable=False)   # Snapshot of title at time of action
    user_email = Column(String, nullable=False)
    details = Column(Text, nullable=True)           # Optional extra context
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class ManagementReview(Base):
    __tablename__ = "management_reviews"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    review_date = Column(DateTime(timezone=True), nullable=True)
    status = Column(Enum(ReviewStatus), default=ReviewStatus.DRAFT)
    attendees = Column(Text, nullable=True)

    # Auto-populated snapshot of ISMS input data at creation time (ISO 27001 clause 9.3)
    input_snapshot = Column(JSON, nullable=True)

    # Manual input fields
    isms_changes = Column(Text, nullable=True)                  # Changes in external/internal issues
    interested_parties_feedback = Column(Text, nullable=True)   # Feedback from interested parties

    # Output fields (decisions from the review)
    decisions = Column(Text, nullable=True)
    action_items = Column(Text, nullable=True)
    resource_needs = Column(Text, nullable=True)
    improvements = Column(Text, nullable=True)

    next_review_date = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class GapAssessment(Base):
    __tablename__ = "gap_assessments"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    assessed_by = Column(String, nullable=False)       # user email
    status = Column(Enum(AssessmentStatus), default=AssessmentStatus.DRAFT)

    # Per-domain scores stored as JSON:
    # {
    #   "Organizational": {"self_score": 2.0, "auto_score": 1.5, "target_score": 4.0, "notes": "..."},
    #   "People": {...},
    #   "Physical": {...},
    #   "Technological": {...}
    # }
    domain_scores = Column(JSON, nullable=True, default=dict)

    overall_self = Column(Integer, nullable=True)       # stored as 0-100 for display
    overall_auto = Column(Integer, nullable=True)       # stored as 0-100 for display
    overall_target = Column(Integer, nullable=True)     # stored as 0-100 for display

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    incident_number = Column(String, unique=True, index=True)  # Auto: INC-001
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    category = Column(Enum(IncidentCategory), nullable=False, default=IncidentCategory.OTHER)
    severity = Column(Enum(IncidentSeverity), nullable=False, default=IncidentSeverity.MEDIUM)
    status = Column(Enum(IncidentStatus), nullable=False, default=IncidentStatus.REPORTED)

    # Key dates
    reported_at = Column(DateTime(timezone=True), server_default=func.now())
    detected_at = Column(DateTime(timezone=True), nullable=True)
    contained_at = Column(DateTime(timezone=True), nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    closed_at = Column(DateTime(timezone=True), nullable=True)

    # People
    reported_by = Column(String, nullable=True)       # who reported
    assigned_to = Column(String, nullable=True)       # who is handling

    # Impact & Analysis
    impact_description = Column(Text, nullable=True)
    affected_assets = Column(Text, nullable=True)     # comma-separated or free text
    root_cause = Column(Text, nullable=True)
    corrective_actions = Column(Text, nullable=True)
    preventive_actions = Column(Text, nullable=True)
    lessons_learned = Column(Text, nullable=True)

    # Linkage to NC (optional — an incident may generate a non-conformity)
    related_nc_id = Column(Integer, ForeignKey("non_conformities.id"), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    related_nc = relationship("NonConformity")

class BCPScenario(Base):
    __tablename__ = "bcp_scenarios"

    id = Column(Integer, primary_key=True, index=True)
    scenario_number = Column(String, unique=True, index=True)  # Auto: BCP-001
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    category = Column(Enum(BCPCategory), nullable=False, default=BCPCategory.OTHER)
    priority = Column(Enum(BCPPriority), nullable=False, default=BCPPriority.MEDIUM)
    status = Column(Enum(BCPStatus), nullable=False, default=BCPStatus.DRAFT)

    # RTO / RPO (in hours)
    rto_hours = Column(Integer, nullable=True)   # Recovery Time Objective
    rpo_hours = Column(Integer, nullable=True)   # Recovery Point Objective

    # Plan details
    affected_processes = Column(Text, nullable=True)
    recovery_strategy = Column(Text, nullable=True)
    responsible = Column(String, nullable=True)
    resources_needed = Column(Text, nullable=True)

    # Testing
    last_tested = Column(DateTime(timezone=True), nullable=True)
    next_test_date = Column(DateTime(timezone=True), nullable=True)
    test_result = Column(Enum(BCPTestResult), nullable=True)
    test_notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
