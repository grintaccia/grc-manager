from pydantic import BaseModel, EmailStr, Field
from typing import List, Literal, Optional, Any
from datetime import datetime
from enum import Enum
import models

# ── Auth ──────────────────────────────────────────────────────────────

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    role: models.Role = models.Role.VIEWER

class UserCreate(UserBase):
    password: str

class AdminUserCreate(BaseModel):
    """Admin creates a user with a temporary password."""
    email: EmailStr
    full_name: Optional[str] = None
    role: models.Role = models.Role.VIEWER
    password: str = Field(..., min_length=6)

class UserUpdate(BaseModel):
    """Admin updates a user's profile."""
    full_name: Optional[str] = None
    role: Optional[models.Role] = None
    is_active: Optional[bool] = None

class ChangePassword(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6)

class User(UserBase):
    id: int
    is_active: bool
    source: str
    created_at: datetime

    class Config:
        from_attributes = True

# ── Gap Assessment ───────────────────────────────────────────────────

class DomainScore(BaseModel):
    self_score: float = Field(0.0, ge=0, le=5)
    auto_score: float = Field(0.0, ge=0, le=5)
    target_score: float = Field(3.0, ge=1, le=5)
    notes: Optional[str] = None

class GapAssessmentCreate(BaseModel):
    title: str
    domain_scores: Optional[dict[str, DomainScore]] = None  # If None, auto-populated on creation

class GapAssessmentUpdate(BaseModel):
    title: Optional[str] = None
    status: Optional[models.AssessmentStatus] = None
    domain_scores: Optional[dict[str, DomainScore]] = None

class GapAssessment(BaseModel):
    id: int
    title: str
    assessed_by: str
    status: models.AssessmentStatus
    domain_scores: Optional[dict[str, DomainScore]] = None
    overall_self: Optional[int] = None
    overall_auto: Optional[int] = None
    overall_target: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class CurrentMaturity(BaseModel):
    """Live-calculated maturity scores from real DB data."""
    domain_scores: dict[str, DomainScore]
    overall_auto: int  # 0-100

# ── Compliance Timeline ──────────────────────────────────────────────

class ComplianceMilestoneUpdate(BaseModel):
    """All fields optional for partial updates."""
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[models.MilestoneStatus] = None
    target_date: Optional[datetime] = None
    completed_date: Optional[datetime] = None
    notes: Optional[str] = None

class ComplianceMilestone(BaseModel):
    id: int
    phase_order: int
    title: str
    description: Optional[str] = None
    status: models.MilestoneStatus
    target_date: Optional[datetime] = None
    completed_date: Optional[datetime] = None
    notes: Optional[str] = None
    auto_source: Optional[str] = None
    auto_progress: Optional[int] = None      # 0-100, calculated on read
    auto_detail: Optional[str] = None        # e.g. "5 of 93 controls"
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class TimelineSummary(BaseModel):
    milestones: List[ComplianceMilestone]
    overall_progress: int                     # 0-100 weighted
    completed_count: int
    total_count: int

# ── Onboarding ───────────────────────────────────────────────────────

class OnboardingData(BaseModel):
    """Data collected during the onboarding wizard."""
    org_name: Optional[str] = None
    industry: Optional[str] = None
    scope_description: Optional[str] = None
    employee_count: Optional[str] = None      # "1-10", "11-50", "51-200", "200+"
    certification_target_date: Optional[str] = None  # ISO date string

class OnboardingStatus(BaseModel):
    completed: bool
    data: OnboardingData


# ── Controls ──────────────────────────────────────────────────────────

class Control(BaseModel):
    id: str           # e.g. "A.5.1"
    title: str
    domain: str
    objective: str
    description: str
    guidance: Optional[str] = None
    status: models.ControlStatus = models.ControlStatus.NOT_STARTED
    owner_id: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class ControlUpdate(BaseModel):
    """All fields optional for partial updates."""
    status: Optional[models.ControlStatus] = None
    owner_id: Optional[int] = None
    notes: Optional[str] = None

class ControlEvidenceSummary(BaseModel):
    """Lightweight control + evidence count for Evidence Completeness Dashboard."""
    control_id: str
    title: str
    domain: str
    status: models.ControlStatus
    evidence_count: int

    class Config:
        from_attributes = True

class ControlGuidanceResponse(BaseModel):
    """Practical implementation guidance for a single control."""
    id: int
    control_id: str
    summary: str
    implementation_steps: list
    evidence_examples: list
    tips: Optional[list] = None
    difficulty: str
    estimated_effort: str

    class Config:
        from_attributes = True

# ── Assets ────────────────────────────────────────────────────────────

class AssetBase(BaseModel):
    name: str
    type: models.AssetType
    description: Optional[str] = None
    confidentiality: int = Field(1, ge=1, le=5)
    integrity: int = Field(1, ge=1, le=5)
    availability: int = Field(1, ge=1, le=5)
    owner_id: Optional[int] = None

class AssetCreate(AssetBase):
    pass

class AssetUpdate(BaseModel):
    """All fields optional for partial updates."""
    name: Optional[str] = None
    type: Optional[models.AssetType] = None
    description: Optional[str] = None
    confidentiality: Optional[int] = Field(None, ge=1, le=5)
    integrity: Optional[int] = Field(None, ge=1, le=5)
    availability: Optional[int] = Field(None, ge=1, le=5)
    owner_id: Optional[int] = None

class Asset(AssetBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Evidence ──────────────────────────────────────────────────────────

class EvidenceBase(BaseModel):
    title: str
    control_id: str
    url: Optional[str] = None
    notes: Optional[str] = None
    is_automated: bool = False
    valid_until: Optional[datetime] = None

class EvidenceCreate(BaseModel):
    """Create evidence without file upload (link / note)."""
    title: str
    control_id: str
    url: Optional[str] = None
    notes: Optional[str] = None
    valid_until: Optional[datetime] = None

class EvidenceUpdate(BaseModel):
    """Partial update for existing evidence."""
    title: Optional[str] = None
    url: Optional[str] = None
    notes: Optional[str] = None
    valid_until: Optional[datetime] = None

class EvidenceSchema(EvidenceBase):
    id: int
    file_path: Optional[str] = None
    collected_by: str
    collected_at: datetime

    class Config:
        from_attributes = True

class BulkEvidenceResponse(BaseModel):
    uploaded: List[EvidenceSchema]
    failed: List[dict]  # [{filename, error}]
    total_uploaded: int
    total_failed: int

# ── People & Training ────────────────────────────────────────────────

class TrainingRecordBase(BaseModel):
    campaign_name: str
    status: str
    due_date: Optional[datetime] = None

class TrainingRecord(TrainingRecordBase):
    id: int
    person_id: int
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class PersonBase(BaseModel):
    email: EmailStr
    full_name: str
    department: Optional[str] = None
    job_title: Optional[str] = None
    manager_email: Optional[str] = None
    is_privileged: bool = False
    status: Literal["active", "inactive"] = "active"

class PersonCreate(PersonBase):
    pass

class PersonUpdate(BaseModel):
    """All fields optional for partial updates."""
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    department: Optional[str] = None
    job_title: Optional[str] = None
    manager_email: Optional[str] = None
    is_privileged: Optional[bool] = None
    status: Optional[Literal["active", "inactive"]] = None

class Person(PersonBase):
    id: int
    last_login: Optional[datetime] = None
    created_at: datetime
    training_records: List[TrainingRecord] = []

    class Config:
        from_attributes = True

class TrainingStats(BaseModel):
    total_people: int
    security_awareness_completion: float

class TrainingCampaignCreate(BaseModel):
    campaign_name: str
    due_date: Optional[datetime] = None
    person_ids: Optional[List[int]] = None  # None = all active people

class TrainingCampaignAssign(BaseModel):
    person_ids: List[int]

class TrainingCampaignSummary(BaseModel):
    campaign_name: str
    total: int
    assigned: int
    completed: int
    overdue: int
    due_date: Optional[datetime] = None

class TrainingRecordUpdate(BaseModel):
    status: Optional[str] = None
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class TrainingRecordWithPerson(BaseModel):
    id: int
    person_id: int
    campaign_name: str
    status: str
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    person_name: str
    person_email: str
    department: Optional[str] = None

# ── Vendors ───────────────────────────────────────────────────────────

class VendorBase(BaseModel):
    name: str
    contact_name: Optional[str] = None
    contact_email: Optional[str] = None
    criticality: Literal["Low", "Medium", "High", "Critical"]
    status: Literal["Active", "Inactive"]
    contract_start: Optional[datetime] = None
    contract_end: Optional[datetime] = None
    description: Optional[str] = None

class VendorCreate(VendorBase):
    pass

class VendorUpdate(BaseModel):
    """All fields optional for partial updates."""
    name: Optional[str] = None
    contact_name: Optional[str] = None
    contact_email: Optional[str] = None
    criticality: Optional[Literal["Low", "Medium", "High", "Critical"]] = None
    status: Optional[Literal["Active", "Inactive"]] = None
    contract_start: Optional[datetime] = None
    contract_end: Optional[datetime] = None
    description: Optional[str] = None

class Vendor(VendorBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Documents ─────────────────────────────────────────────────────────

class DocumentBase(BaseModel):
    code: str
    title: str
    type: str  # Policy, Procedure, Standard, etc.
    status: models.DocumentStatus = models.DocumentStatus.DRAFT
    version: str = "1.0"
    google_drive_url: Optional[str] = None
    owner_id: Optional[int] = None
    reviewer_email: Optional[str] = None
    next_review_date: Optional[datetime] = None
    description: Optional[str] = None
    control_ids: Optional[List[str]] = None

class DocumentCreate(DocumentBase):
    pass

class DocumentUpdate(BaseModel):
    """All fields optional for partial updates."""
    code: Optional[str] = None
    title: Optional[str] = None
    type: Optional[str] = None
    status: Optional[models.DocumentStatus] = None
    version: Optional[str] = None
    google_drive_url: Optional[str] = None
    owner_id: Optional[int] = None
    reviewer_email: Optional[str] = None
    next_review_date: Optional[datetime] = None
    description: Optional[str] = None
    control_ids: Optional[List[str]] = None

class Document(DocumentBase):
    id: int
    reviewed_at: Optional[datetime] = None
    reviewed_by: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── SoA ───────────────────────────────────────────────────────────────

class SoAEntryBase(BaseModel):
    is_applicable: bool = True
    justification: Optional[str] = None
    implementation_details: Optional[str] = None

class SoAEntryUpdate(SoAEntryBase):
    pass

class SoAEntry(SoAEntryBase):
    id: int
    control_id: str

    class Config:
        from_attributes = True

class ControlWithSoA(BaseModel):
    id: str
    title: str
    domain: str
    objective: str
    description: str
    soa_entry: Optional[SoAEntry] = None
    risk_count: int = 0

    class Config:
        from_attributes = True

class SoAStats(BaseModel):
    total_controls: int
    applicable_count: int
    excluded_count: int
    implemented_count: int  # Controls with implementation details

# ── Dashboard ─────────────────────────────────────────────────────────

class ReadinessBreakdown(BaseModel):
    label: str
    score: float          # 0-100
    weight: float         # 0.0-1.0
    detail: str           # e.g. "15 of 93 controls"

class DashboardStats(BaseModel):
    iso27001_coverage: float
    total_controls: int
    implemented: int
    in_progress: int
    not_started: int
    total_risks: int
    high_risks: int
    critical_risks: int
    total_assets: int
    total_people: int
    training_completion: float
    total_vendors: int
    critical_vendors: int
    total_documents: int
    approved_documents: int
    soa_applicable_count: int
    soa_implemented_count: int
    last_sync: Optional[datetime] = None
    audit_readiness_score: float = 0.0
    readiness_breakdown: list[ReadinessBreakdown] = []
    # Evidence expiry stats
    total_evidence: int = 0
    expired_evidence: int = 0
    expiring_evidence: int = 0
    # Incident stats
    total_incidents: int = 0
    open_incidents: int = 0
    critical_incidents: int = 0
    # BCP stats
    total_bcp_scenarios: int = 0
    tested_bcp_scenarios: int = 0
    overdue_bcp_tests: int = 0

# ── Risk Categories ──────────────────────────────────────────────────

class RiskCategoryBase(BaseModel):
    name: str
    description: Optional[str] = None

class RiskCategoryCreate(RiskCategoryBase):
    pass

class RiskCategoryUpdate(BaseModel):
    """All fields optional for partial updates."""
    name: Optional[str] = None
    description: Optional[str] = None

class RiskCategory(RiskCategoryBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# ── Risk Owners ──────────────────────────────────────────────────────

class RiskOwnerBase(BaseModel):
    name: str
    description: Optional[str] = None

class RiskOwnerCreate(RiskOwnerBase):
    pass

class RiskOwnerUpdate(BaseModel):
    """All fields optional for partial updates."""
    name: Optional[str] = None
    description: Optional[str] = None

class RiskOwner(RiskOwnerBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True

# ── Risks ─────────────────────────────────────────────────────────────

class RiskBase(BaseModel):
    title: str
    description: str
    asset_id: int
    risk_category_id: Optional[int] = None

    # Threat & Vulnerability
    threat: Optional[str] = None
    vulnerability: Optional[str] = None

    # Current Risk
    likelihood: int = Field(..., ge=1, le=5)
    impact: int = Field(..., ge=1, le=5)

    # Treatment
    treatment_option: models.TreatmentOption = models.TreatmentOption.TBD
    controls_annex_a: Optional[List[str]] = None
    controls_to_implement: Optional[str] = None
    treatment_plan: Optional[str] = None

    # Residual Risk
    residual_likelihood: Optional[int] = Field(None, ge=1, le=5)
    residual_impact: Optional[int] = Field(None, ge=1, le=5)

    # Ownership
    status: models.RiskStatus = models.RiskStatus.UNPLANNED
    risk_owner_id: Optional[int] = None
    owner_id: Optional[int] = None

    # Review Cycle
    next_review_date: Optional[datetime] = None

class RiskCreate(RiskBase):
    pass

class RiskUpdate(BaseModel):
    """All fields optional for partial updates."""
    title: Optional[str] = None
    description: Optional[str] = None
    asset_id: Optional[int] = None
    risk_category_id: Optional[int] = None

    threat: Optional[str] = None
    vulnerability: Optional[str] = None

    likelihood: Optional[int] = Field(None, ge=1, le=5)
    impact: Optional[int] = Field(None, ge=1, le=5)

    treatment_option: Optional[models.TreatmentOption] = None
    controls_annex_a: Optional[List[str]] = None
    controls_to_implement: Optional[str] = None
    treatment_plan: Optional[str] = None

    residual_likelihood: Optional[int] = Field(None, ge=1, le=5)
    residual_impact: Optional[int] = Field(None, ge=1, le=5)

    status: Optional[models.RiskStatus] = None
    risk_owner_id: Optional[int] = None
    owner_id: Optional[int] = None

    # Review Cycle
    next_review_date: Optional[datetime] = None

class Risk(RiskBase):
    id: int
    risk_id: str
    risk_level: int
    residual_risk: Optional[int] = None
    last_reviewed_at: Optional[datetime] = None
    last_reviewed_by: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Audits ────────────────────────────────────────────────────────────

class AuditFindingBase(BaseModel):
    audit_id: int
    control_id: Optional[str] = None
    finding_type: models.FindingType = models.FindingType.OBSERVATION
    title: str
    description: Optional[str] = None
    evidence_ref: Optional[str] = None
    status: models.FindingStatus = models.FindingStatus.OPEN
    due_date: Optional[datetime] = None

class AuditFindingCreate(AuditFindingBase):
    pass

class AuditFindingUpdate(BaseModel):
    control_id: Optional[str] = None
    finding_type: Optional[models.FindingType] = None
    title: Optional[str] = None
    description: Optional[str] = None
    evidence_ref: Optional[str] = None
    status: Optional[models.FindingStatus] = None
    due_date: Optional[datetime] = None

class AuditFinding(AuditFindingBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class AuditBase(BaseModel):
    title: str
    audit_type: models.AuditType = models.AuditType.INTERNAL
    status: models.AuditStatus = models.AuditStatus.PLANNED
    scope: Optional[str] = None
    lead_auditor: Optional[str] = None
    objectives: Optional[str] = None
    planned_start: Optional[datetime] = None
    planned_end: Optional[datetime] = None
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    conclusion: Optional[str] = None

class AuditCreate(AuditBase):
    pass

class AuditUpdate(BaseModel):
    title: Optional[str] = None
    audit_type: Optional[models.AuditType] = None
    status: Optional[models.AuditStatus] = None
    scope: Optional[str] = None
    lead_auditor: Optional[str] = None
    objectives: Optional[str] = None
    planned_start: Optional[datetime] = None
    planned_end: Optional[datetime] = None
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    conclusion: Optional[str] = None

class Audit(AuditBase):
    id: int
    created_at: datetime
    updated_at: Optional[datetime] = None
    findings: List[AuditFinding] = []

    class Config:
        from_attributes = True

class AuditSummary(AuditBase):
    """Audit without nested findings — for list endpoints."""
    id: int
    finding_count: int = 0
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Non-Conformities ─────────────────────────────────────────────────

class NonConformityBase(BaseModel):
    finding_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    severity: models.NCSeverity = models.NCSeverity.MINOR
    root_cause: Optional[str] = None
    corrective_action: Optional[str] = None
    preventive_action: Optional[str] = None
    status: models.NCStatus = models.NCStatus.OPEN
    responsible: Optional[str] = None
    due_date: Optional[datetime] = None

class NonConformityCreate(NonConformityBase):
    pass

class NonConformityUpdate(BaseModel):
    finding_id: Optional[int] = None
    title: Optional[str] = None
    description: Optional[str] = None
    severity: Optional[models.NCSeverity] = None
    root_cause: Optional[str] = None
    corrective_action: Optional[str] = None
    preventive_action: Optional[str] = None
    status: Optional[models.NCStatus] = None
    responsible: Optional[str] = None
    due_date: Optional[datetime] = None

class NonConformity(NonConformityBase):
    id: int
    nc_number: str
    closed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Activity Log ─────────────────────────────────────────────────────

class ActivityLogEntry(BaseModel):
    id: int
    action: str             # created, updated, deleted
    entity_type: str        # audit, finding, non_conformity, etc.
    entity_id: str
    entity_title: str
    user_email: str
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

# ── Management Reviews (ISO 27001 clause 9.3) ───────────────────────

class ManagementReviewBase(BaseModel):
    title: str
    review_date: Optional[datetime] = None
    status: models.ReviewStatus = models.ReviewStatus.DRAFT
    attendees: Optional[str] = None
    isms_changes: Optional[str] = None
    interested_parties_feedback: Optional[str] = None
    decisions: Optional[str] = None
    action_items: Optional[str] = None
    resource_needs: Optional[str] = None
    improvements: Optional[str] = None
    next_review_date: Optional[datetime] = None

class ManagementReviewCreate(ManagementReviewBase):
    pass

class ManagementReviewUpdate(BaseModel):
    title: Optional[str] = None
    review_date: Optional[datetime] = None
    status: Optional[models.ReviewStatus] = None
    attendees: Optional[str] = None
    isms_changes: Optional[str] = None
    interested_parties_feedback: Optional[str] = None
    decisions: Optional[str] = None
    action_items: Optional[str] = None
    resource_needs: Optional[str] = None
    improvements: Optional[str] = None
    next_review_date: Optional[datetime] = None

class ManagementReview(ManagementReviewBase):
    id: int
    input_snapshot: Optional[dict] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Incident Schemas ─────────────────────────────────────────────────

class IncidentBase(BaseModel):
    title: str
    description: Optional[str] = None
    category: models.IncidentCategory = models.IncidentCategory.OTHER
    severity: models.IncidentSeverity = models.IncidentSeverity.MEDIUM
    status: models.IncidentStatus = models.IncidentStatus.REPORTED
    detected_at: Optional[datetime] = None
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    impact_description: Optional[str] = None
    affected_assets: Optional[str] = None
    root_cause: Optional[str] = None
    corrective_actions: Optional[str] = None
    preventive_actions: Optional[str] = None
    lessons_learned: Optional[str] = None
    related_nc_id: Optional[int] = None

class IncidentCreate(IncidentBase):
    pass

class IncidentUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[models.IncidentCategory] = None
    severity: Optional[models.IncidentSeverity] = None
    status: Optional[models.IncidentStatus] = None
    detected_at: Optional[datetime] = None
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    impact_description: Optional[str] = None
    affected_assets: Optional[str] = None
    root_cause: Optional[str] = None
    corrective_actions: Optional[str] = None
    preventive_actions: Optional[str] = None
    lessons_learned: Optional[str] = None
    related_nc_id: Optional[int] = None

class Incident(IncidentBase):
    id: int
    incident_number: str
    reported_at: Optional[datetime] = None
    contained_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

# ── Business Continuity (ISO 27001 A.5.29, A.5.30) ──────────────────

class BCPScenarioBase(BaseModel):
    name: str
    description: Optional[str] = None
    category: models.BCPCategory = models.BCPCategory.OTHER
    priority: models.BCPPriority = models.BCPPriority.MEDIUM
    status: models.BCPStatus = models.BCPStatus.DRAFT
    rto_hours: Optional[int] = None
    rpo_hours: Optional[int] = None
    affected_processes: Optional[str] = None
    recovery_strategy: Optional[str] = None
    responsible: Optional[str] = None
    resources_needed: Optional[str] = None
    next_test_date: Optional[datetime] = None
    test_result: Optional[models.BCPTestResult] = None
    test_notes: Optional[str] = None

class BCPScenarioCreate(BCPScenarioBase):
    pass

class BCPScenarioUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[models.BCPCategory] = None
    priority: Optional[models.BCPPriority] = None
    status: Optional[models.BCPStatus] = None
    rto_hours: Optional[int] = None
    rpo_hours: Optional[int] = None
    affected_processes: Optional[str] = None
    recovery_strategy: Optional[str] = None
    responsible: Optional[str] = None
    resources_needed: Optional[str] = None
    next_test_date: Optional[datetime] = None
    test_result: Optional[models.BCPTestResult] = None
    test_notes: Optional[str] = None

class BCPScenario(BCPScenarioBase):
    id: int
    scenario_number: str
    last_tested: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ── Application Settings ──────────────────────────────────────────────

class GeneralSettings(BaseModel):
    """Organization / general app settings."""
    org_name: Optional[str] = None
    industry: Optional[str] = None
    scope_description: Optional[str] = None
    employee_count: Optional[str] = None
    certification_target_date: Optional[str] = None

class GeneralSettingsUpdate(BaseModel):
    org_name: Optional[str] = None
    industry: Optional[str] = None
    scope_description: Optional[str] = None
    employee_count: Optional[str] = None
    certification_target_date: Optional[str] = None

class IntegrationSettings(BaseModel):
    """Read-only view of integration config (API keys masked)."""
    google_client_id: Optional[str] = None
    openai_api_key_configured: bool = False
    openai_api_key_hint: Optional[str] = None   # last 4 chars
    openai_model: str = "gpt-4o-mini"

class IntegrationSettingsUpdate(BaseModel):
    """Writable integration config. None = don't change, '' = clear."""
    google_client_id: Optional[str] = None
    openai_api_key: Optional[str] = None
    openai_model: Optional[str] = None

class SecuritySettings(BaseModel):
    access_token_expire_minutes: int = 30
    cors_origins: List[str] = []

class SecuritySettingsUpdate(BaseModel):
    access_token_expire_minutes: Optional[int] = None
    cors_origins: Optional[List[str]] = None

class PublicSettings(BaseModel):
    """Non-authenticated settings (used by Login page)."""
    google_client_id: Optional[str] = None


# ── Certification Guide ──────────────────────────────────────────────

class RequirementStatusOut(BaseModel):
    id: str
    title: str
    iso_clause: str
    is_mandatory: bool
    check_type: str
    status: str          # NOT_STARTED | IN_PROGRESS | SATISFIED
    detail: str
    help_text: str
    drafter_template_id: Optional[str] = None
    link: str

class NextStepOut(BaseModel):
    priority: int
    title: str
    detail: str
    link: str
    module: str
    drafter_template_id: Optional[str] = None

class CurrentPhaseOut(BaseModel):
    phase_order: Optional[int] = None
    title: Optional[str] = None
    progress: Optional[int] = 0
    detail: Optional[str] = ""
    status: Optional[str] = None

class CertificationOverview(BaseModel):
    overall_progress: int
    completed_phases: int
    total_phases: int
    mandatory_satisfied: int
    mandatory_total: int
    recommended_satisfied: int
    recommended_total: int

class CertificationStatusOut(BaseModel):
    current_phase: CurrentPhaseOut
    next_steps: List[NextStepOut]
    overview: CertificationOverview
    milestones: List[dict]   # reuse enriched milestone dicts from timeline
