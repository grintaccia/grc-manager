export interface User {
    id: number;
    email: string;
    full_name: string;
    role: 'ADMIN' | 'CONTRIBUTOR' | 'VIEWER';
    is_active: boolean;
    source: string;
    created_at: string;
}

export interface Control {
    id: string;
    title: string;
    domain: string;
    objective: string;
    description: string;
    guidance?: string;
    status: 'NOT_STARTED' | 'PLANNED' | 'IN_PROGRESS' | 'IMPLEMENTED' | 'TESTED' | 'VERIFIED';
    owner_id?: number;
    notes?: string;
    created_at: string;
    updated_at?: string;
    evidence?: Evidence[];
}

export interface ControlGuidance {
    id: number;
    control_id: string;
    summary: string;
    implementation_steps: string[];
    evidence_examples: string[];
    tips?: string[];
    difficulty: 'EASY' | 'MEDIUM' | 'HARD';
    estimated_effort: string;
}

export interface Evidence {
    id: number;
    title: string;
    file_path?: string;
    url?: string;
    notes?: string;
    control_id: string;
    collected_by: string;
    collected_at: string;
    is_automated: boolean;
    valid_until?: string;
}

export interface TrainingRecord {
    id: number;
    person_id: number;
    campaign_name: string;
    completed_at?: string;
    status: 'Assigned' | 'Completed' | 'Overdue';
    due_date?: string;
}

export interface Person {
    id: number;
    email: string;
    full_name: string;
    department?: string;
    job_title?: string;
    manager_email?: string;
    is_privileged: boolean;
    status: string;
    last_login?: string;
    created_at: string;
    training_records: TrainingRecord[];
}

export interface TrainingStats {
    total_people: number;
    security_awareness_completion: number;
}

export interface Vendor {
    id: number;
    name: string;
    contact_name?: string;
    contact_email?: string;
    criticality: 'Low' | 'Medium' | 'High' | 'Critical';
    status: 'Active' | 'Inactive';
    contract_start?: string;
    contract_end?: string;
    description?: string;
    created_at: string;
    updated_at?: string;
}

export type DocumentStatus = 'DRAFT' | 'REVIEW' | 'APPROVED' | 'PUBLISHED' | 'ARCHIVED';

export interface Document {
    id: number;
    code: string;
    title: string;
    type: string;
    status: DocumentStatus;
    version: string;
    google_drive_url?: string;
    owner_id?: number;
    reviewer_email?: string;
    reviewed_at?: string;
    reviewed_by?: string;
    next_review_date?: string;
    description?: string;
    control_ids?: string[];
    created_at: string;
    updated_at?: string;
}

export interface SoAEntry {
    id: number;
    control_id: string;
    is_applicable: boolean;
    justification?: string;
    implementation_details?: string;
}

export interface ControlWithSoA {
    id: string;
    title: string;
    domain: string;
    objective: string;
    description: string;
    soa_entry?: SoAEntry;
    risk_count: number;
}

export interface SoAStats {
    total_controls: number;
    applicable_count: number;
    excluded_count: number;
    implemented_count: number;
}

export interface ControlEvidenceSummary {
    control_id: string;
    title: string;
    domain: string;
    status: string;
    evidence_count: number;
}

export interface ReadinessBreakdown {
    label: string;
    score: number;        // 0-100
    weight: number;       // 0.0-1.0
    detail: string;       // e.g. "15 of 93 controls"
}

export interface DashboardStats {
    iso27001_coverage: number;
    total_controls: number;
    implemented: number;
    in_progress: number;
    not_started: number;
    total_risks: number;
    high_risks: number;
    critical_risks: number;
    total_assets: number;
    total_people: number;
    training_completion: number;
    total_vendors: number;
    critical_vendors: number;
    total_documents: number;
    approved_documents: number;
    soa_applicable_count: number;
    soa_implemented_count: number;
    last_sync?: string;
    audit_readiness_score: number;
    readiness_breakdown: ReadinessBreakdown[];
    // Evidence expiry stats
    total_evidence: number;
    expired_evidence: number;
    expiring_evidence: number;
    // Incident stats
    total_incidents: number;
    open_incidents: number;
    critical_incidents: number;
    // BCP stats
    total_bcp_scenarios: number;
    tested_bcp_scenarios: number;
    overdue_bcp_tests: number;
}

export interface LoginResponse {
    access_token: string;
    token_type: string;
}

// Risk Register Types
export type RiskStatus = 'UNPLANNED' | 'PLANNED' | 'IN_PROGRESS' | 'ACCEPTED' | 'IMPLEMENTED';
export type TreatmentOption = 'TBD' | 'MITIGATE' | 'TRANSFER_SHARE' | 'ACCEPT' | 'AVOID';

export interface RiskCategory {
    id: number;
    name: string;
    description?: string;
    created_at: string;
}

export interface RiskOwner {
    id: number;
    name: string;
    description?: string;
    created_at: string;
}

export interface Risk {
    id: number;
    risk_id: string;
    title: string;
    description: string;
    asset_id: number;
    risk_category_id?: number;

    // Threat & Vulnerability
    threat?: string;
    vulnerability?: string;

    // Current Risk Assessment
    likelihood: number; // 1-5
    impact: number; // 1-5
    risk_level: number;

    // Treatment
    treatment_option: TreatmentOption;
    controls_annex_a?: string[];
    controls_to_implement?: string;
    treatment_plan?: string;

    // Residual Risk
    residual_likelihood?: number; // 1-5
    residual_impact?: number; // 1-5
    residual_risk?: number;

    // Ownership & Status
    status: RiskStatus;
    risk_owner_id?: number;
    owner_id?: number;

    // Review Cycle
    next_review_date?: string;
    last_reviewed_at?: string;
    last_reviewed_by?: string;

    created_at: string;
    updated_at?: string;
}

export type AssetType = 'DATA' | 'HARDWARE' | 'SOFTWARE' | 'PEOPLE' | 'SERVICE' | 'VENDOR' | 'LOCATION';

export interface Asset {
    id: number;
    name: string;
    type: AssetType;
    description?: string;
    confidentiality: number;
    integrity: number;
    availability: number;
    owner_id?: number;
    created_at: string;
    updated_at?: string;
}

// Audit Types
export type AuditType = 'INTERNAL' | 'EXTERNAL';
export type AuditStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CLOSED';
export type FindingType = 'OBSERVATION' | 'MINOR_NC' | 'MAJOR_NC' | 'OPPORTUNITY';
export type FindingStatus = 'OPEN' | 'IN_PROGRESS' | 'CLOSED';

export interface AuditFinding {
    id: number;
    audit_id: number;
    control_id?: string;
    finding_type: FindingType;
    title: string;
    description?: string;
    evidence_ref?: string;
    status: FindingStatus;
    due_date?: string;
    created_at: string;
    updated_at?: string;
}

export interface Audit {
    id: number;
    title: string;
    audit_type: AuditType;
    status: AuditStatus;
    scope?: string;
    lead_auditor?: string;
    objectives?: string;
    planned_start?: string;
    planned_end?: string;
    actual_start?: string;
    actual_end?: string;
    conclusion?: string;
    created_at: string;
    updated_at?: string;
    findings: AuditFinding[];
}

export interface AuditSummary {
    id: number;
    title: string;
    audit_type: AuditType;
    status: AuditStatus;
    scope?: string;
    lead_auditor?: string;
    objectives?: string;
    planned_start?: string;
    planned_end?: string;
    actual_start?: string;
    actual_end?: string;
    conclusion?: string;
    finding_count: number;
    created_at: string;
    updated_at?: string;
}

// Non-Conformity Types
export type NCSeverity = 'MINOR' | 'MAJOR';
export type NCStatus = 'OPEN' | 'INVESTIGATION' | 'ACTION_PLANNED' | 'ACTION_IMPLEMENTED' | 'VERIFIED' | 'CLOSED';

export interface NonConformity {
    id: number;
    nc_number: string;
    finding_id?: number;
    title: string;
    description?: string;
    severity: NCSeverity;
    root_cause?: string;
    corrective_action?: string;
    preventive_action?: string;
    status: NCStatus;
    responsible?: string;
    due_date?: string;
    closed_at?: string;
    created_at: string;
    updated_at?: string;
}

// Activity Log
export interface ActivityLogEntry {
    id: number;
    action: string;         // created, updated, deleted
    entity_type: string;    // audit, finding, non_conformity, etc.
    entity_id: string;
    entity_title: string;
    user_email: string;
    details?: string;
    created_at: string;
}

// Management Reviews (ISO 27001 clause 9.3)
export type ReviewStatus = 'DRAFT' | 'COMPLETED';

export interface InputSnapshot {
    captured_at: string;
    risk_summary: { total: number; high: number; critical: number };
    audit_summary: { total_audits: number; completed_audits: number; open_findings: number };
    nc_summary: { total: number; open: number; major: number };
    controls_summary: { total: number; implemented: number; in_progress: number; not_started: number };
    evidence_summary: { total: number; expired: number; controls_covered: number };
    training_completion: number;
    documents_summary: { total: number; approved: number };
    audit_readiness_score: number;
}

// Notifications
export interface NotificationItem {
    id: string;
    type: string;
    severity: 'critical' | 'warning' | 'info';
    title: string;
    message: string;
    entity_type: string;
    entity_id: string;
    due_date?: string;
}

export interface NotificationsResponse {
    total: number;
    critical: number;
    warning: number;
    info: number;
    items: NotificationItem[];
}

export interface ManagementReview {
    id: number;
    title: string;
    review_date?: string;
    status: ReviewStatus;
    attendees?: string;
    input_snapshot?: InputSnapshot;
    isms_changes?: string;
    interested_parties_feedback?: string;
    decisions?: string;
    action_items?: string;
    resource_needs?: string;
    improvements?: string;
    next_review_date?: string;
    created_at: string;
    updated_at?: string;
}

// Gap Assessment
export type AssessmentStatus = 'DRAFT' | 'COMPLETED';

export interface DomainScore {
    self_score: number;
    auto_score: number;
    target_score: number;
    notes?: string;
}

export interface GapAssessment {
    id: number;
    title: string;
    assessed_by: string;
    status: AssessmentStatus;
    domain_scores?: Record<string, DomainScore>;
    overall_self?: number;
    overall_auto?: number;
    overall_target?: number;
    created_at: string;
    updated_at?: string;
}

export interface CurrentMaturity {
    domain_scores: Record<string, DomainScore>;
    overall_auto: number;
}

// Compliance Timeline
export type MilestoneStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED';

export interface ComplianceMilestone {
    id: number;
    phase_order: number;
    title: string;
    description?: string;
    status: MilestoneStatus;
    target_date?: string;
    completed_date?: string;
    notes?: string;
    auto_source?: string;
    auto_progress?: number;    // 0-100
    auto_detail?: string;      // e.g. "5 of 93 controls"
    created_at: string;
    updated_at?: string;
}

export interface TimelineSummary {
    milestones: ComplianceMilestone[];
    overall_progress: number;   // 0-100
    completed_count: number;
    total_count: number;
}

// Onboarding
export interface OnboardingData {
    org_name?: string;
    industry?: string;
    scope_description?: string;
    employee_count?: string;
    certification_target_date?: string;
}

export interface OnboardingStatus {
    completed: boolean;
    data: OnboardingData;
}

// CSV Import
export interface CsvImportResult {
    entity_type: string;
    total_rows: number;
    created: number;
    skipped: number;
    error_count: number;
    errors: CsvImportError[];
}

export interface CsvImportError {
    row: number;
    error: string;
}

export interface CsvColumnSpec {
    required_columns: string[];
    optional_columns: string[];
    column_help: Record<string, string>;
}

// Incident Management (ISO 27001 Annex A.5.24-A.5.28)
export type IncidentSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type IncidentStatus = 'REPORTED' | 'INVESTIGATING' | 'CONTAINED' | 'RESOLVED' | 'CLOSED';
export type IncidentCategory =
    | 'DATA_BREACH'
    | 'MALWARE'
    | 'UNAUTHORIZED_ACCESS'
    | 'PHYSICAL'
    | 'SERVICE_DISRUPTION'
    | 'SOCIAL_ENGINEERING'
    | 'POLICY_VIOLATION'
    | 'OTHER';

export interface Incident {
    id: number;
    incident_number: string;
    title: string;
    description?: string;
    category: IncidentCategory;
    severity: IncidentSeverity;
    status: IncidentStatus;
    reported_at?: string;
    detected_at?: string;
    contained_at?: string;
    resolved_at?: string;
    closed_at?: string;
    reported_by?: string;
    assigned_to?: string;
    impact_description?: string;
    affected_assets?: string;
    root_cause?: string;
    corrective_actions?: string;
    preventive_actions?: string;
    lessons_learned?: string;
    related_nc_id?: number;
    created_at: string;
    updated_at?: string;
}

// Training Management (ISO 27001 A.6.3)
export interface TrainingCampaignSummary {
    campaign_name: string;
    total: number;
    assigned: number;
    completed: number;
    overdue: number;
    due_date?: string;
}

export interface TrainingCampaignCreate {
    campaign_name: string;
    due_date?: string;
    person_ids?: number[];
}

export interface TrainingRecordWithPerson {
    id: number;
    person_id: number;
    campaign_name: string;
    status: 'Assigned' | 'Completed' | 'Overdue';
    due_date?: string;
    completed_at?: string;
    person_name: string;
    person_email: string;
    department?: string;
}

// Business Continuity Planning (ISO 27001 A.5.29, A.5.30)
export type BCPCategory =
    | 'NATURAL_DISASTER'
    | 'CYBER_ATTACK'
    | 'INFRASTRUCTURE_FAILURE'
    | 'HUMAN_ERROR'
    | 'SUPPLY_CHAIN'
    | 'PANDEMIC'
    | 'OTHER';

export type BCPPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type BCPStatus = 'DRAFT' | 'APPROVED' | 'TESTED' | 'NEEDS_REVIEW';
export type BCPTestResult = 'PASSED' | 'PARTIAL' | 'FAILED';

export interface BCPScenario {
    id: number;
    scenario_number: string;
    name: string;
    description?: string;
    category: BCPCategory;
    priority: BCPPriority;
    status: BCPStatus;
    rto_hours?: number;
    rpo_hours?: number;
    affected_processes?: string;
    recovery_strategy?: string;
    responsible?: string;
    resources_needed?: string;
    last_tested?: string;
    next_test_date?: string;
    test_result?: BCPTestResult;
    test_notes?: string;
    created_at: string;
    updated_at?: string;
}

// Application Settings (Phase 15)
export interface GeneralSettings {
    org_name?: string;
    industry?: string;
    scope_description?: string;
    employee_count?: string;
    certification_target_date?: string;
}

export interface IntegrationSettings {
    google_client_id?: string;
    openai_api_key_configured: boolean;
    openai_api_key_hint?: string;
    openai_model: string;
}

export interface SecuritySettings {
    access_token_expire_minutes: number;
    cors_origins: string[];
}

export interface PublicSettings {
    google_client_id?: string;
}

// Certification Guide (Phase 16)
export interface RequirementStatusItem {
    id: string;
    title: string;
    iso_clause: string;
    is_mandatory: boolean;
    check_type: string;
    status: 'NOT_STARTED' | 'IN_PROGRESS' | 'SATISFIED';
    detail: string;
    help_text: string;
    drafter_template_id?: string;
    link: string;
}

export interface NextStep {
    priority: number;
    title: string;
    detail: string;
    link: string;
    module: string;
    drafter_template_id?: string;
}

export interface CurrentPhase {
    phase_order: number | null;
    title: string | null;
    progress: number;
    detail: string;
    status: string | null;
}

export interface CertificationOverview {
    overall_progress: number;
    completed_phases: number;
    total_phases: number;
    mandatory_satisfied: number;
    mandatory_total: number;
    recommended_satisfied: number;
    recommended_total: number;
}

export interface CertificationStatus {
    current_phase: CurrentPhase;
    next_steps: NextStep[];
    overview: CertificationOverview;
    milestones: ComplianceMilestone[];
}
