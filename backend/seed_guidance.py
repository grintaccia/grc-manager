"""
ISO 27001:2022 Annex A — Practical implementation guidance for SMBs.
93 controls across 4 domains.
"""

CONTROL_GUIDANCE = [
    # ═══════════════════════════════════════════════════════════════
    # ORGANIZATIONAL CONTROLS (A.5.1 – A.5.37)
    # ═══════════════════════════════════════════════════════════════
    {
        "control_id": "A.5.1",
        "summary": "You need a formal information security policy approved by management. This is the foundation document that shows your company takes security seriously.",
        "implementation_steps": [
            "Draft an information security policy covering scope, objectives, and commitments",
            "Have top management review and formally approve (sign) the policy",
            "Communicate the policy to all employees and relevant external parties",
            "Publish the policy on your intranet or shared drive",
            "Schedule annual reviews to keep the policy current"
        ],
        "evidence_examples": [
            "Signed information security policy PDF",
            "Email or communication record showing distribution to staff",
            "Policy review log with dates and approver names"
        ],
        "tips": [
            "Start with a 2-3 page policy — keep it simple and readable, not a 50-page tome",
            "Use free ISO 27001 policy templates as a starting point",
            "Make sure the CEO or owner actually signs it — auditors check this"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-4 hours"
    },
    {
        "control_id": "A.5.2",
        "summary": "Define who is responsible for what in information security. In a small company, one person may wear multiple hats, but roles must be documented.",
        "implementation_steps": [
            "Identify key security roles (ISMS Manager, Asset Owners, Risk Owners)",
            "Document responsibilities for each role in a RACI matrix or responsibility table",
            "Assign roles to specific people (by name or position)",
            "Communicate assignments to all relevant personnel",
            "Include security responsibilities in job descriptions"
        ],
        "evidence_examples": [
            "RACI matrix or roles-and-responsibilities document",
            "Updated job descriptions mentioning security duties",
            "Appointment letters or emails for key roles"
        ],
        "tips": [
            "In a small company the IT manager often doubles as ISMS manager — that's fine, just document it",
            "Don't create roles nobody fills — be realistic about your size"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.5.3",
        "summary": "Make sure no single person can both initiate and approve critical actions. This prevents fraud and errors.",
        "implementation_steps": [
            "Identify critical processes (payments, access provisioning, code deployment)",
            "Map which roles currently perform each step of these processes",
            "Implement separation where one person requests and another approves",
            "Document the segregation rules in your procedures"
        ],
        "evidence_examples": [
            "Process flow diagrams showing approval chains",
            "Access control configuration showing separated permissions",
            "Segregation of duties matrix"
        ],
        "tips": [
            "In very small teams full segregation may be impossible — document compensating controls like management review logs",
            "Focus on the highest-risk processes first: financial and access management"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.5.4",
        "summary": "Management must actively support and enforce information security, not just sign a policy and forget about it.",
        "implementation_steps": [
            "Include information security as a standing agenda item in management meetings",
            "Have management communicate the importance of security to all staff",
            "Ensure management provides adequate resources (budget, time, tools)",
            "Document management commitment in meeting minutes"
        ],
        "evidence_examples": [
            "Management meeting minutes mentioning security topics",
            "Budget allocation records for security initiatives",
            "Management communication emails about security importance"
        ],
        "tips": [
            "A quarterly 15-minute security update in management meetings is sufficient",
            "Management commitment is the #1 thing auditors look for — make it visible"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
    {
        "control_id": "A.5.5",
        "summary": "Know which authorities to contact in case of security incidents — law enforcement, data protection authority, regulators.",
        "implementation_steps": [
            "Identify relevant authorities for your industry and location",
            "Create a contact list with names, phone numbers, and procedures",
            "Define when and how to escalate to authorities",
            "Store the contact list where it's accessible during emergencies"
        ],
        "evidence_examples": [
            "Authority contact list document",
            "Incident response procedure referencing authority notification",
            "Records of any past communications with authorities"
        ],
        "tips": [
            "For EU companies: include your national Data Protection Authority (DPA) for GDPR breach notifications",
            "Keep both digital and printed copies of emergency contacts"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
    {
        "control_id": "A.5.6",
        "summary": "Stay connected with security communities and industry groups to learn about emerging threats and best practices.",
        "implementation_steps": [
            "Identify relevant industry associations, CERTs, and security forums",
            "Subscribe to security mailing lists and advisories",
            "Assign someone to monitor and share relevant threat information",
            "Document memberships and subscriptions"
        ],
        "evidence_examples": [
            "List of subscribed security mailing lists and forums",
            "Membership confirmations for industry groups",
            "Examples of threat alerts received and shared internally"
        ],
        "tips": [
            "Free resources: CERT newsletters, OWASP, NIST alerts, vendor security bulletins",
            "Even just subscribing to your software vendors' security advisories counts"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
    {
        "control_id": "A.5.7",
        "summary": "Collect and analyze information about threats relevant to your organization so you can prepare defenses proactively.",
        "implementation_steps": [
            "Subscribe to threat intelligence feeds relevant to your industry",
            "Establish a process to review threat alerts weekly or monthly",
            "Assess applicability of threats to your environment",
            "Feed findings into your risk assessment process",
            "Document threat intelligence reviews"
        ],
        "evidence_examples": [
            "Threat intelligence review log or meeting notes",
            "Subscriptions to threat feeds or CVE databases",
            "Risk assessment updates based on new threat information"
        ],
        "tips": [
            "You don't need expensive threat intel platforms — free CVE feeds, CERT advisories, and vendor bulletins work fine for SMBs",
            "A monthly 30-minute review of security news relevant to your tech stack is sufficient"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "2-3 hours setup + 1 hour/month"
    },
    {
        "control_id": "A.5.8",
        "summary": "Consider information security when starting any new project — don't bolt it on at the end.",
        "implementation_steps": [
            "Add a security checklist to your project initiation template",
            "Require a brief security impact assessment for new projects",
            "Include security requirements in project plans",
            "Review security aspects at project milestones"
        ],
        "evidence_examples": [
            "Project template with security checklist section",
            "Completed security assessments for recent projects",
            "Project plans showing security tasks and milestones"
        ],
        "tips": [
            "A simple 5-question security checklist for new projects is enough — does it handle personal data? Does it need new access? etc.",
            "This applies to IT projects and business projects alike"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.5.9",
        "summary": "Maintain a complete list of all information assets (data, hardware, software, services) and assign owners to each.",
        "implementation_steps": [
            "Create an asset register covering hardware, software, data, and services",
            "Assign an owner to each asset who is responsible for its security",
            "Classify assets by importance (confidentiality, integrity, availability)",
            "Review and update the register at least quarterly",
            "Use your GRC Manager asset module to maintain this"
        ],
        "evidence_examples": [
            "Asset register/inventory (exported from GRC Manager)",
            "Evidence of asset ownership assignments",
            "Asset review meeting minutes or update logs"
        ],
        "tips": [
            "Start with a spreadsheet or use the Assets module in this tool — don't overcomplicate it",
            "Focus on business-critical assets first, then expand",
            "Include cloud services (SaaS, IaaS) as assets too"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1-2 days"
    },
    {
        "control_id": "A.5.10",
        "summary": "Define rules for how employees can use company assets — what's acceptable and what's not.",
        "implementation_steps": [
            "Draft an Acceptable Use Policy covering internet, email, devices, and data",
            "Cover personal use of company devices, social media, and cloud storage",
            "Have all employees read and acknowledge the policy",
            "Include consequences for violations"
        ],
        "evidence_examples": [
            "Acceptable Use Policy document",
            "Signed acknowledgment forms from employees",
            "Policy distribution records"
        ],
        "tips": [
            "Be realistic — banning all personal use is impractical; set reasonable boundaries",
            "Cover BYOD (bring your own device) if employees use personal phones for work"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.5.11",
        "summary": "When employees leave, make sure they return all company assets — laptops, access cards, keys, data.",
        "implementation_steps": [
            "Create an offboarding checklist covering all asset types",
            "Include asset return verification in the exit process",
            "Coordinate between HR, IT, and facilities for departing employees",
            "Document asset returns with signatures"
        ],
        "evidence_examples": [
            "Offboarding checklist template",
            "Completed return forms for departed employees",
            "Asset register updates showing returned items"
        ],
        "tips": [
            "Include digital assets: revoke cloud accounts, retrieve shared passwords, transfer file ownership",
            "Do this BEFORE the employee's last day, not after"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
    {
        "control_id": "A.5.12",
        "summary": "Classify your information into sensitivity levels (e.g., Public, Internal, Confidential, Restricted) so people know how to handle it.",
        "implementation_steps": [
            "Define 3-4 classification levels appropriate for your organization",
            "Create a classification guide with examples for each level",
            "Train employees on how to classify information",
            "Apply classification to existing critical documents"
        ],
        "evidence_examples": [
            "Information classification policy with level definitions",
            "Classification guide with practical examples",
            "Training records showing staff were trained on classification"
        ],
        "tips": [
            "Keep it simple: 3 levels (Public/Internal/Confidential) works fine for most SMBs",
            "Focus on classifying new documents going forward — don't try to reclassify everything at once"
        ],
        "difficulty": "EASY",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.5.13",
        "summary": "Mark documents and data with their classification level so handlers know the sensitivity at a glance.",
        "implementation_steps": [
            "Define labelling conventions (headers, footers, file naming, email subject tags)",
            "Create document templates with built-in classification labels",
            "Apply labels to existing critical documents",
            "Train staff on using the labelling system"
        ],
        "evidence_examples": [
            "Labelling procedure document",
            "Document templates with classification headers/footers",
            "Examples of labelled documents"
        ],
        "tips": [
            "Add classification to Word/PDF templates and email signatures — it becomes automatic",
            "For digital files, use folder structures that reflect classification levels"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.5.14",
        "summary": "Protect information when it's being transferred — via email, file sharing, physical transport, or APIs.",
        "implementation_steps": [
            "Define rules for how information can be transferred (email, cloud, USB, etc.)",
            "Require encryption for confidential data in transit",
            "Establish secure file sharing methods (e.g., encrypted email, secure portals)",
            "Document approved transfer methods by classification level"
        ],
        "evidence_examples": [
            "Information transfer policy",
            "Configuration showing email encryption (TLS) is enabled",
            "Approved file sharing tools list"
        ],
        "tips": [
            "Most email providers already use TLS — verify it's enabled",
            "Block USB drives if possible, or allow only encrypted ones",
            "Use your existing cloud sharing tools (Google Drive, SharePoint) with proper permissions rather than email attachments"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.5.15",
        "summary": "Control who can access what information and systems based on business needs — the principle of least privilege.",
        "implementation_steps": [
            "Define an access control policy based on business requirements",
            "Implement the principle of least privilege across all systems",
            "Document access rules for each critical system/application",
            "Review access rights periodically (at least quarterly)"
        ],
        "evidence_examples": [
            "Access control policy document",
            "Access rights matrix per system",
            "Quarterly access review records"
        ],
        "tips": [
            "Start with your most critical systems (email, ERP, file shares) and expand",
            "Use groups/roles rather than individual permissions where possible"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1-2 days"
    },
    {
        "control_id": "A.5.16",
        "summary": "Manage the full lifecycle of user identities — creation, modification, and deletion of accounts.",
        "implementation_steps": [
            "Define a process for creating new user accounts (triggered by HR onboarding)",
            "Establish naming conventions and unique identifier rules",
            "Implement a process for modifying access when roles change",
            "Ensure prompt deactivation of accounts when people leave"
        ],
        "evidence_examples": [
            "Identity management procedure document",
            "User provisioning request forms/tickets",
            "Records of account deactivation for departed employees"
        ],
        "tips": [
            "Use a ticketing system or even email approvals to create an audit trail for account changes",
            "If you use Google Workspace or Microsoft 365, their admin console is your identity management system"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.5.17",
        "summary": "Manage passwords and authentication secrets properly — strong passwords, MFA, no sharing.",
        "implementation_steps": [
            "Define a password policy (minimum length, complexity, rotation)",
            "Enable multi-factor authentication (MFA) on all critical systems",
            "Implement a password manager for the organization",
            "Prohibit password sharing and document the rules"
        ],
        "evidence_examples": [
            "Password policy document",
            "Screenshots showing MFA is enabled on key systems",
            "Password manager deployment records"
        ],
        "tips": [
            "MFA is the single most impactful security measure — prioritize it over complex password rules",
            "Modern guidance: long passphrases (12+ chars) over complex short passwords",
            "A team password manager (Bitwarden, 1Password) costs very little and solves most password problems"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "2-4 hours"
    },
    {
        "control_id": "A.5.18",
        "summary": "Manage access rights throughout their lifecycle — grant, review, revoke. Don't let permissions accumulate.",
        "implementation_steps": [
            "Implement formal access request and approval process",
            "Review access rights when employees change roles",
            "Conduct periodic access reviews (at least every 6 months)",
            "Promptly revoke access when no longer needed"
        ],
        "evidence_examples": [
            "Access request/approval records",
            "Periodic access review reports with findings",
            "Evidence of access revocation for role changes or departures"
        ],
        "tips": [
            "Access reviews don't have to be painful — export user lists from key systems and have managers confirm",
            "Set calendar reminders for quarterly reviews"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-6 hours setup + 2 hours/quarter"
    },
    {
        "control_id": "A.5.19",
        "summary": "Assess and manage information security risks from your suppliers and third-party service providers.",
        "implementation_steps": [
            "Identify all suppliers who access or process your information",
            "Assess the security risk level of each supplier",
            "Define minimum security requirements for suppliers",
            "Include security clauses in supplier contracts"
        ],
        "evidence_examples": [
            "Supplier register with risk classifications (use GRC Manager Vendors module)",
            "Supplier security assessment questionnaire template",
            "Contracts with security clauses highlighted"
        ],
        "tips": [
            "Focus on high-risk suppliers first — those who access personal data or critical systems",
            "For cloud services, check if they have ISO 27001 or SOC 2 certification — that simplifies your assessment"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1-2 days"
    },
    {
        "control_id": "A.5.20",
        "summary": "Include specific information security requirements in contracts with suppliers.",
        "implementation_steps": [
            "Create a standard security clause template for contracts",
            "Include data protection, incident notification, and audit rights",
            "Review existing critical supplier contracts for security gaps",
            "Negotiate security improvements where needed"
        ],
        "evidence_examples": [
            "Security clause template for supplier contracts",
            "Contracts with security clauses in place",
            "Contract review checklist"
        ],
        "tips": [
            "Create a standard security addendum that can be attached to any contract",
            "Prioritize contracts for renewal — add security clauses when contracts are renewed"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-5 hours"
    },
    {
        "control_id": "A.5.21",
        "summary": "Manage security risks in the ICT supply chain — consider risks from your suppliers' suppliers.",
        "implementation_steps": [
            "Identify critical ICT suppliers and their sub-contractors",
            "Include supply chain security requirements in contracts",
            "Require suppliers to notify you of significant sub-contractor changes",
            "Monitor supply chain risk as part of regular risk reviews"
        ],
        "evidence_examples": [
            "ICT supply chain risk assessment",
            "Contract clauses covering sub-contractor management",
            "Supply chain monitoring records"
        ],
        "tips": [
            "For most SMBs, focus on your direct cloud/SaaS providers and ask about their security certifications",
            "Software Bill of Materials (SBOM) is relevant if you develop software"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.5.22",
        "summary": "Regularly monitor and review your suppliers' security performance — don't just assess them once and forget.",
        "implementation_steps": [
            "Define a supplier review schedule (annually for critical, biannually for others)",
            "Collect and review supplier security reports (SOC 2, ISO certs, pen test summaries)",
            "Track supplier security incidents that may affect you",
            "Document review outcomes and any required improvements"
        ],
        "evidence_examples": [
            "Supplier review schedule and completed review records",
            "Collected supplier security certifications/reports",
            "Meeting minutes from supplier review sessions"
        ],
        "tips": [
            "Ask major cloud vendors for their SOC 2 reports — most provide them upon request",
            "Set calendar reminders for annual supplier reviews"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "2-4 hours/year per critical supplier"
    },
    {
        "control_id": "A.5.23",
        "summary": "Manage security risks specific to cloud services — know what you're responsible for vs. what the provider handles.",
        "implementation_steps": [
            "Inventory all cloud services in use (SaaS, IaaS, PaaS)",
            "Understand the shared responsibility model for each service",
            "Configure cloud security settings (MFA, encryption, logging)",
            "Define a cloud services approval process to prevent shadow IT"
        ],
        "evidence_examples": [
            "Cloud services inventory with risk classification",
            "Shared responsibility documentation per service",
            "Cloud security configuration screenshots (MFA enabled, etc.)"
        ],
        "tips": [
            "Most SMBs are heavy SaaS users — focus on securing your configuration, not the infrastructure",
            "Enable audit logging in all cloud services that support it"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-6 hours"
    },
    {
        "control_id": "A.5.24",
        "summary": "Prepare an incident response plan BEFORE incidents happen — know who does what when things go wrong.",
        "implementation_steps": [
            "Create an incident response plan with roles, communication channels, and escalation paths",
            "Define incident severity levels and response times",
            "Establish an incident response team (even if it's just 2-3 people)",
            "Create incident response templates and checklists",
            "Test the plan with a tabletop exercise at least annually"
        ],
        "evidence_examples": [
            "Incident response plan document",
            "Incident classification and severity matrix",
            "Tabletop exercise records and lessons learned"
        ],
        "tips": [
            "Keep the plan simple and actionable — a 3-page plan people actually follow beats a 30-page plan nobody reads",
            "Include after-hours contact information and communication channels"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1 day"
    },
    {
        "control_id": "A.5.25",
        "summary": "Have a process to assess security events and decide whether they are actual incidents requiring response.",
        "implementation_steps": [
            "Define criteria for what constitutes a security event vs. an incident",
            "Create a triage process for evaluating reported events",
            "Assign responsibility for event assessment",
            "Document assessment decisions and rationale"
        ],
        "evidence_examples": [
            "Event assessment criteria and decision tree",
            "Incident triage records or ticket logs",
            "Documented event-to-incident escalation examples"
        ],
        "tips": [
            "Use a simple decision tree: Is data at risk? Is a system compromised? Is there regulatory impact?",
            "Not every event is an incident — define thresholds to avoid alert fatigue"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.5.26",
        "summary": "Respond to confirmed security incidents following your documented procedures — contain, eradicate, recover.",
        "implementation_steps": [
            "Follow your incident response plan phases: contain, investigate, eradicate, recover",
            "Document all actions taken during incident response",
            "Communicate with affected parties as required",
            "Preserve evidence for potential legal or forensic needs"
        ],
        "evidence_examples": [
            "Completed incident response records/tickets",
            "Communication records with affected parties",
            "Post-incident reports"
        ],
        "tips": [
            "Document everything in real-time during an incident — memories fade quickly",
            "If you suspect a data breach involving personal data, check GDPR 72-hour notification requirements"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "2-3 hours (procedure setup)"
    },
    {
        "control_id": "A.5.27",
        "summary": "Learn from security incidents to prevent recurrence — conduct post-incident reviews and update controls.",
        "implementation_steps": [
            "Conduct a post-incident review (lessons learned) for every significant incident",
            "Identify root causes and contributing factors",
            "Define corrective actions to prevent recurrence",
            "Update risk assessments and controls based on findings",
            "Share learnings across the organization (anonymized if needed)"
        ],
        "evidence_examples": [
            "Post-incident review reports",
            "Corrective action records linked to incidents",
            "Updated risk assessments reflecting incident learnings"
        ],
        "tips": [
            "Use a blame-free approach — focus on systemic improvements, not individual fault",
            "Even near-misses deserve a brief review"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours per incident review"
    },
    {
        "control_id": "A.5.28",
        "summary": "Know how to properly collect and preserve digital evidence in case you need it for legal proceedings or investigations.",
        "implementation_steps": [
            "Define evidence collection procedures (who, how, chain of custody)",
            "Ensure audit logs are protected from tampering",
            "Document the evidence handling process",
            "Train incident responders on evidence preservation basics"
        ],
        "evidence_examples": [
            "Evidence collection procedure document",
            "Chain of custody form template",
            "Audit log protection configuration (write-once storage, centralized logging)"
        ],
        "tips": [
            "The key rule: don't modify original evidence — work on copies",
            "For most SMBs, having centralized tamper-proof logs is the most important aspect"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.5.29",
        "summary": "Maintain information security even during disruptive events — don't let a crisis create security gaps.",
        "implementation_steps": [
            "Identify security requirements during disruption scenarios (fire, flood, pandemic)",
            "Include security measures in business continuity plans",
            "Define minimum security controls that must be maintained during disruptions",
            "Test security during business continuity exercises"
        ],
        "evidence_examples": [
            "Business continuity plan with security sections highlighted",
            "Minimum security controls list for disruption scenarios",
            "BCP exercise records showing security aspects were tested"
        ],
        "tips": [
            "COVID taught us: remote work during crises needs VPN, MFA, and clear data handling rules",
            "Focus on your top 5 critical systems — what's the minimum security for each during a crisis?"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.5.30",
        "summary": "Ensure your ICT infrastructure can recover from disruptions — backups, failover, recovery procedures.",
        "implementation_steps": [
            "Define Recovery Time Objectives (RTO) and Recovery Point Objectives (RPO) for critical systems",
            "Implement backup and recovery procedures aligned with RTO/RPO",
            "Test backup restoration at least annually",
            "Document ICT continuity procedures"
        ],
        "evidence_examples": [
            "RTO/RPO definitions per critical system",
            "Backup configuration and schedule documentation",
            "Backup restoration test records with results"
        ],
        "tips": [
            "Test your backups regularly — an untested backup is not a backup",
            "Cloud services (Google Workspace, Microsoft 365) have their own backup policies — verify they meet your needs"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1 day"
    },
    {
        "control_id": "A.5.31",
        "summary": "Identify and comply with all legal, regulatory, and contractual requirements related to information security.",
        "implementation_steps": [
            "Create a register of applicable laws, regulations, and contractual obligations",
            "Map requirements to specific controls and processes",
            "Assign responsibility for monitoring regulatory changes",
            "Review compliance status at least annually"
        ],
        "evidence_examples": [
            "Legal and regulatory requirements register",
            "Compliance mapping matrix (requirement → control)",
            "Annual compliance review records"
        ],
        "tips": [
            "For EU companies: GDPR is almost certainly applicable — include it",
            "Check industry-specific regulations (healthcare, finance, etc.)",
            "Review customer contracts for security requirements — they're often more demanding than laws"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-6 hours"
    },
    {
        "control_id": "A.5.32",
        "summary": "Respect and protect intellectual property rights — software licenses, copyrights, patents.",
        "implementation_steps": [
            "Maintain a software license inventory",
            "Implement controls to prevent unauthorized software installation",
            "Define rules for using open-source software",
            "Regularly audit software compliance"
        ],
        "evidence_examples": [
            "Software license register",
            "Software installation policy",
            "License compliance audit records"
        ],
        "tips": [
            "Check all installed software against valid licenses at least annually",
            "Open-source doesn't mean license-free — track open-source licenses too"
        ],
        "difficulty": "EASY",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.5.33",
        "summary": "Protect important records from loss, destruction, and falsification according to legal and business requirements.",
        "implementation_steps": [
            "Define a records retention schedule based on legal and business needs",
            "Implement secure storage for critical records",
            "Protect records from unauthorized modification or deletion",
            "Dispose of records securely when retention periods expire"
        ],
        "evidence_examples": [
            "Records retention schedule",
            "Storage security configuration (access controls, backup)",
            "Records disposal procedure and logs"
        ],
        "tips": [
            "Key retention periods: financial records (10 years in most countries), HR records (varies), contracts (duration + 5 years)",
            "Digital records need backup; paper records need fire-safe storage"
        ],
        "difficulty": "EASY",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.5.34",
        "summary": "Protect personally identifiable information (PII) according to applicable privacy laws like GDPR.",
        "implementation_steps": [
            "Identify all personal data you process and create a data processing inventory",
            "Implement appropriate technical and organizational measures for PII protection",
            "Appoint a data protection contact (or DPO if required)",
            "Create a privacy notice and obtain consent where required",
            "Implement data subject rights processes (access, deletion, portability)"
        ],
        "evidence_examples": [
            "Data processing inventory / Records of Processing Activities (ROPA)",
            "Privacy policy/notice",
            "Data Protection Impact Assessments for high-risk processing",
            "Data subject request handling procedure"
        ],
        "tips": [
            "If you process EU personal data, GDPR applies regardless of your company size",
            "Map personal data flows first — you can't protect what you don't know about"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1-2 days"
    },
    {
        "control_id": "A.5.35",
        "summary": "Have your information security management system independently reviewed to ensure it's working effectively.",
        "implementation_steps": [
            "Plan independent reviews at regular intervals (at least annually)",
            "Engage qualified internal or external reviewers",
            "Provide reviewers with access to ISMS documentation and evidence",
            "Address review findings with corrective actions",
            "Report review results to management"
        ],
        "evidence_examples": [
            "Independent review plan and schedule",
            "Review reports with findings",
            "Corrective action records from review findings"
        ],
        "tips": [
            "Internal audit by a trained employee from a different department can satisfy this — you don't always need external auditors",
            "This is essentially your internal audit program — use the Audits module in GRC Manager"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1-2 days (for the review itself)"
    },
    {
        "control_id": "A.5.36",
        "summary": "Regularly check that your actual practices match your documented policies and standards.",
        "implementation_steps": [
            "Include policy compliance checks in internal audit plans",
            "Conduct periodic spot-checks on compliance with key policies",
            "Track and remediate non-compliance findings",
            "Report compliance status to management"
        ],
        "evidence_examples": [
            "Compliance check records or audit reports",
            "Non-compliance findings and corrective actions",
            "Management reports on compliance status"
        ],
        "tips": [
            "Pick 2-3 policies per quarter to spot-check rather than trying to audit everything at once",
            "Common gaps: password policy compliance, clean desk, software licensing"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours per check"
    },
    {
        "control_id": "A.5.37",
        "summary": "Document your operating procedures so that tasks are performed consistently and correctly, even when key people are absent.",
        "implementation_steps": [
            "Identify critical operational processes that need documented procedures",
            "Write step-by-step procedures for each (backup, user provisioning, incident response, etc.)",
            "Keep procedures current — review when processes change",
            "Make procedures accessible to the people who need them"
        ],
        "evidence_examples": [
            "Documented operating procedures for critical processes",
            "Procedure review log showing regular updates",
            "Evidence that procedures are accessible (shared drive, wiki)"
        ],
        "tips": [
            "Start with your top 5 critical IT processes — you can expand later",
            "Keep procedures practical: screenshots and step-by-step guides work better than abstract narratives"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1-2 days (for initial set of procedures)"
    },
    # ═══════════════════════════════════════════════════════════════
    # PEOPLE CONTROLS (A.6.1 – A.6.8)
    # ═══════════════════════════════════════════════════════════════
    {
        "control_id": "A.6.1",
        "summary": "Screen job candidates before hiring — verify backgrounds, qualifications, and references proportional to the role's access to sensitive information.",
        "implementation_steps": [
            "Define screening requirements based on role sensitivity (basic for general staff, thorough for privileged access)",
            "Include background/reference checks in the recruitment process",
            "Verify qualifications and employment history for sensitive roles",
            "Document screening results (pass/fail) in HR records"
        ],
        "evidence_examples": [
            "Screening policy or procedure document",
            "Background check records (anonymized for audit)",
            "Screening criteria matrix by role type"
        ],
        "tips": [
            "For most SMB roles, checking references and verifying identity is sufficient",
            "Enhanced screening (criminal records, credit checks) only needed for roles with access to financial data or critical systems"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours (procedure setup)"
    },
    {
        "control_id": "A.6.2",
        "summary": "Include information security responsibilities in employment contracts — employees must know their security obligations from day one.",
        "implementation_steps": [
            "Add information security clauses to employment contract templates",
            "Include reference to the information security policy and acceptable use policy",
            "Define consequences for security policy violations",
            "Ensure existing employees have acknowledged security responsibilities"
        ],
        "evidence_examples": [
            "Employment contract template with security clauses highlighted",
            "Signed employee acknowledgments of security responsibilities",
            "HR process showing security clauses in onboarding"
        ],
        "tips": [
            "Work with your legal/HR to add a single paragraph referencing the security policy — you don't need pages of legalese",
            "For existing employees without updated contracts, use a separate acknowledgment form"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.6.3",
        "summary": "Train all employees on information security awareness — make sure everyone knows the basics and their role in keeping the company secure.",
        "implementation_steps": [
            "Develop or procure security awareness training content",
            "Deliver training to all employees at onboarding and at least annually",
            "Cover key topics: phishing, passwords, data handling, incident reporting",
            "Track training completion and test comprehension",
            "Update training content based on emerging threats"
        ],
        "evidence_examples": [
            "Training materials/slides/videos",
            "Training attendance records with dates and completions",
            "Quiz/test results",
            "Training schedule for the current year"
        ],
        "tips": [
            "Free resources exist: Google Phishing Quiz, SANS security awareness posters, KnowBe4 free tools",
            "Short monthly security tips (5 min) are more effective than one annual 2-hour session",
            "Run a simulated phishing campaign — it's the best awareness test"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1-2 days (setup) + 2 hours/quarter"
    },
    {
        "control_id": "A.6.4",
        "summary": "Have a formal disciplinary process for security policy violations — people need to know there are consequences.",
        "implementation_steps": [
            "Define a graduated disciplinary process for security violations",
            "Communicate the process to all employees",
            "Align with existing HR disciplinary procedures",
            "Document any security-related disciplinary actions"
        ],
        "evidence_examples": [
            "Disciplinary policy/procedure referencing security violations",
            "Employee acknowledgment of the policy",
            "Records of any disciplinary actions taken (anonymized)"
        ],
        "tips": [
            "Usually you can add security violations to your existing HR disciplinary policy — no need for a separate one",
            "Focus on education first, discipline second — most violations are due to ignorance, not malice"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
    {
        "control_id": "A.6.5",
        "summary": "Define security responsibilities that continue after an employee leaves or changes role — confidentiality obligations, data return, access revocation.",
        "implementation_steps": [
            "Include post-employment confidentiality obligations in contracts",
            "Create an offboarding security checklist (account revocation, data return, NDA reminders)",
            "Ensure knowledge transfer includes security-relevant information",
            "Process role changes as partial offboarding + re-onboarding"
        ],
        "evidence_examples": [
            "Offboarding checklist with security items",
            "Evidence of timely account deactivation for leavers",
            "Post-employment NDA or confidentiality clause in contracts"
        ],
        "tips": [
            "Revoke access on the last working day, not days or weeks later",
            "For role changes, review and adjust access rights — don't just add new permissions on top of old ones"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.6.6",
        "summary": "Use confidentiality/NDA agreements for employees and external parties who access sensitive information.",
        "implementation_steps": [
            "Create NDA templates for employees and external parties",
            "Ensure all employees sign an NDA or have confidentiality clauses in their contracts",
            "Require NDAs from contractors, consultants, and vendors before granting access",
            "Review and update NDA terms periodically"
        ],
        "evidence_examples": [
            "NDA/confidentiality agreement templates",
            "Signed NDAs or contracts with confidentiality clauses",
            "Register of signed agreements"
        ],
        "tips": [
            "Most employment contracts already include confidentiality clauses — verify and document this",
            "For short-term contractors, a standalone NDA signed before access is granted works well"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.6.7",
        "summary": "Secure remote working arrangements — protect data and systems when employees work from home or on the road.",
        "implementation_steps": [
            "Create a remote working policy covering security requirements",
            "Require VPN or zero-trust access for remote connections to company systems",
            "Define rules for home office security (screen locks, secure Wi-Fi, no public networks)",
            "Ensure remote devices meet minimum security standards (encryption, antivirus, MFA)"
        ],
        "evidence_examples": [
            "Remote working policy document",
            "VPN or secure access configuration documentation",
            "Remote device security checklist",
            "Employee acknowledgment of remote working rules"
        ],
        "tips": [
            "Post-COVID, most companies already have remote working — document what you're already doing",
            "Require full disk encryption and screen lock timeout on all remote devices",
            "If employees use personal devices, define minimum security standards (BYOD policy)"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.6.8",
        "summary": "Make it easy for employees to report security events — suspicious emails, lost devices, unauthorized access attempts.",
        "implementation_steps": [
            "Create a simple security event reporting procedure",
            "Provide multiple reporting channels (email, phone, ticket system, chat)",
            "Train employees to recognize what to report",
            "Acknowledge reports promptly and provide feedback"
        ],
        "evidence_examples": [
            "Security event reporting procedure document",
            "Reporting channel documentation (where/how to report)",
            "Records of reported events",
            "Training materials covering event reporting"
        ],
        "tips": [
            "Make reporting frictionless — a dedicated email alias like security@company.com works well",
            "Never punish people for reporting — even false positives",
            "Include security reporting in your onboarding process"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
    # ═══════════════════════════════════════════════════════════════
    # PHYSICAL CONTROLS (A.7.1 – A.7.14)
    # ═══════════════════════════════════════════════════════════════
    {
        "control_id": "A.7.1",
        "summary": "Define physical security zones to protect areas containing sensitive information and systems — not everyone should be able to walk everywhere.",
        "implementation_steps": [
            "Identify areas containing sensitive information or systems (server rooms, archives, etc.)",
            "Define physical security perimeters and zones (public, internal, restricted)",
            "Implement physical barriers appropriate to each zone (locked doors, badge access)",
            "Document the physical security zones on a floor plan"
        ],
        "evidence_examples": [
            "Floor plan showing security zones",
            "Physical security policy document",
            "Photos of physical barriers (badge readers, locked doors)"
        ],
        "tips": [
            "For a small office: reception area = public zone, office space = internal zone, server room/closet = restricted zone",
            "Even a locked door with a key sign-out log counts as a security perimeter"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.7.2",
        "summary": "Control physical access to secure areas — use badges, keys, or locks and keep records of who enters.",
        "implementation_steps": [
            "Implement access controls for restricted areas (keys, badges, codes)",
            "Maintain a visitor log for secure areas",
            "Escort visitors in restricted areas",
            "Review and update physical access rights regularly"
        ],
        "evidence_examples": [
            "Access control system configuration or key register",
            "Visitor log entries",
            "Physical access review records"
        ],
        "tips": [
            "A simple sign-in/sign-out book for the server room is a valid control for small offices",
            "Don't prop open secure doors — this is the #1 finding in physical security audits"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "2-4 hours"
    },
    {
        "control_id": "A.7.3",
        "summary": "Protect offices, rooms, and facilities that contain information assets — server rooms, file storage areas, meeting rooms with whiteboards.",
        "implementation_steps": [
            "Ensure server rooms and network closets are locked when unattended",
            "Secure file cabinets containing sensitive paper documents",
            "Consider visual privacy in meeting rooms (blinds, screen positioning)",
            "Restrict access to facilities based on need"
        ],
        "evidence_examples": [
            "Photos showing locked server room, secured cabinets",
            "Facility security assessment checklist",
            "Access control records for secure rooms"
        ],
        "tips": [
            "If your 'server room' is a closet, make sure it locks and only authorized people have the key",
            "Whiteboards in meeting rooms visible from outside? Use blinds or erase after meetings"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.7.4",
        "summary": "Monitor physical access to sensitive areas — know who entered and when.",
        "implementation_steps": [
            "Implement monitoring for critical areas (CCTV, badge access logs, alarm systems)",
            "Review access logs or camera footage periodically",
            "Ensure monitoring systems are protected from tampering",
            "Define retention periods for monitoring records"
        ],
        "evidence_examples": [
            "CCTV installation records or badge access system logs",
            "Monitoring review procedure",
            "Evidence of periodic log reviews"
        ],
        "tips": [
            "Badge access logs are often sufficient — CCTV is nice but not strictly required for most SMBs",
            "If using CCTV, check local privacy laws regarding employee monitoring and signage requirements"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-6 hours"
    },
    {
        "control_id": "A.7.5",
        "summary": "Protect against physical and environmental threats — fire, flood, earthquake, power failure.",
        "implementation_steps": [
            "Identify environmental threats relevant to your location",
            "Implement appropriate protections (fire suppression, UPS, water detection)",
            "Ensure fire extinguishers and alarms are maintained and tested",
            "Create emergency procedures for environmental events"
        ],
        "evidence_examples": [
            "Environmental risk assessment for office/server room",
            "Fire safety equipment inspection records",
            "UPS/generator maintenance logs",
            "Emergency procedures document"
        ],
        "tips": [
            "At minimum: fire extinguisher near server room, smoke detector, UPS for critical servers",
            "Don't put servers under water pipes or next to windows — basic but often overlooked"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.7.6",
        "summary": "Define rules for working in secure areas — no phones, no unauthorized photography, escorted visitors.",
        "implementation_steps": [
            "Define rules for behavior in secure areas (server rooms, data centers)",
            "Communicate rules to all who access these areas",
            "Post rules visibly at secure area entrances",
            "Monitor compliance with secure area rules"
        ],
        "evidence_examples": [
            "Secure area rules document or posted signage",
            "Visitor briefing procedures",
            "Compliance monitoring records"
        ],
        "tips": [
            "For a small server room: 'No food/drink, log entry/exit, report anything unusual' is sufficient",
            "Print rules on a sign and post it on the server room door"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
    {
        "control_id": "A.7.7",
        "summary": "Implement clear desk and clear screen policies — don't leave sensitive information visible on desks or screens.",
        "implementation_steps": [
            "Create a clear desk and clear screen policy",
            "Require screen locks when away from the desk (auto-lock after 5 minutes)",
            "Provide lockable drawers or cabinets for sensitive documents",
            "Conduct periodic spot-checks for compliance"
        ],
        "evidence_examples": [
            "Clear desk and clear screen policy",
            "Screenshot of auto-lock GPO/MDM configuration",
            "Spot-check compliance reports"
        ],
        "tips": [
            "Set auto-lock to 5 minutes via Group Policy or MDM — don't rely on users remembering",
            "Provide shredders for document disposal at convenient locations"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
    {
        "control_id": "A.7.8",
        "summary": "Position and protect equipment to reduce risks from environmental threats, unauthorized access, and hazards.",
        "implementation_steps": [
            "Position servers and network equipment in appropriate locations (ventilated, secure, away from hazards)",
            "Protect cabling from damage and unauthorized access",
            "Ensure adequate cooling and ventilation for IT equipment",
            "Secure equipment against theft where necessary"
        ],
        "evidence_examples": [
            "Server room/closet photos showing proper equipment siting",
            "Temperature monitoring records",
            "Equipment security measures (locks, cable ties)"
        ],
        "tips": [
            "Monitor server room temperature — a simple IoT sensor with alerts costs under 50 EUR",
            "Keep servers off the floor to protect from minor flooding"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.7.9",
        "summary": "Protect company assets when they're taken outside the office — laptops, mobile devices, USB drives.",
        "implementation_steps": [
            "Define rules for taking equipment off-premises",
            "Require full disk encryption on all portable devices",
            "Implement remote wipe capability for mobile devices",
            "Maintain a log of assets taken off-premises for extended periods"
        ],
        "evidence_examples": [
            "Off-premises asset policy",
            "Encryption configuration evidence (BitLocker, FileVault screenshots)",
            "MDM configuration showing remote wipe capability"
        ],
        "tips": [
            "Full disk encryption is the single most important control for laptops — enable BitLocker (Windows) or FileVault (Mac)",
            "Consider laptop locks for conferences and co-working spaces"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "2-4 hours"
    },
    {
        "control_id": "A.7.10",
        "summary": "Manage storage media (USB drives, hard drives, tapes) throughout their lifecycle — from use to secure disposal.",
        "implementation_steps": [
            "Define a storage media handling policy (authorized types, encryption, labelling)",
            "Implement controls for removable media (restrict USB ports, encrypted drives only)",
            "Establish secure disposal procedures (physical destruction or secure erase)",
            "Track removable media containing sensitive data"
        ],
        "evidence_examples": [
            "Storage media policy",
            "USB restriction configuration (GPO/MDM screenshot)",
            "Media disposal records or certificates of destruction"
        ],
        "tips": [
            "Simplest approach: block USB storage via GPO/MDM and use cloud sharing instead",
            "For disposal: physical destruction is cheapest and most reliable for hard drives"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.7.11",
        "summary": "Protect supporting utilities — power, cooling, internet connectivity — that your IT systems depend on.",
        "implementation_steps": [
            "Install UPS units for critical servers and network equipment",
            "Ensure adequate cooling for server rooms",
            "Consider redundant internet connections for critical operations",
            "Schedule regular maintenance for supporting utilities"
        ],
        "evidence_examples": [
            "UPS installation records and battery test logs",
            "Server room temperature monitoring records",
            "Internet service contract details (redundancy if applicable)",
            "Maintenance schedule and records"
        ],
        "tips": [
            "A basic UPS (500-1000 EUR) gives 15-30 minutes of runtime — enough for graceful shutdown",
            "For internet: a 4G/5G backup connection costs little and prevents full outages"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.7.12",
        "summary": "Protect power and network cabling from interception, interference, and damage.",
        "implementation_steps": [
            "Route cables through protected conduits or cable trays",
            "Separate power and network cables to prevent interference",
            "Label network cables for easy identification",
            "Restrict access to wiring closets and patch panels"
        ],
        "evidence_examples": [
            "Photos of cable management and protected routing",
            "Network diagram showing cable paths",
            "Locked wiring closet access records"
        ],
        "tips": [
            "Good cable management is mostly common sense — label cables, use cable trays, lock the network closet",
            "Wireless networks reduce cabling concerns but introduce their own security requirements"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.7.13",
        "summary": "Maintain equipment properly to ensure availability and integrity — regular servicing, warranty management.",
        "implementation_steps": [
            "Create an equipment maintenance schedule",
            "Follow manufacturer recommendations for maintenance",
            "Keep maintenance records and warranty information",
            "Ensure only authorized personnel perform maintenance"
        ],
        "evidence_examples": [
            "Equipment maintenance schedule",
            "Maintenance records/logs",
            "Warranty and service contract documentation"
        ],
        "tips": [
            "For servers and network equipment, track warranty dates and plan replacements",
            "Consider maintenance contracts for critical equipment — faster repair times"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.7.14",
        "summary": "Securely dispose of or re-use equipment — wipe data before selling, recycling, or discarding any device.",
        "implementation_steps": [
            "Define a secure disposal/re-use procedure",
            "Use certified data wiping tools or physical destruction for storage media",
            "Obtain certificates of destruction from disposal vendors",
            "Remove all data and license keys before re-using equipment"
        ],
        "evidence_examples": [
            "Equipment disposal procedure document",
            "Certificates of data destruction",
            "Disposal records with dates, methods, and responsible persons"
        ],
        "tips": [
            "Free tools: DBAN (Darik's Boot and Nuke) for hard drive wiping",
            "For SSDs, use manufacturer-provided secure erase tools — standard overwrite doesn't work for flash storage",
            "If in doubt, physically destroy the drive — a drill through the platters works"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours (procedure) + 30 min per device"
    },
    # ═══════════════════════════════════════════════════════════════
    # TECHNOLOGICAL CONTROLS (A.8.1 – A.8.34)
    # ═══════════════════════════════════════════════════════════════
    {
        "control_id": "A.8.1",
        "summary": "Secure user endpoint devices — laptops, desktops, phones, tablets. These are the most common attack entry point.",
        "implementation_steps": [
            "Define security requirements for all endpoint devices (encryption, antivirus, updates, screen lock)",
            "Implement an MDM (Mobile Device Management) solution or Group Policy for enforcement",
            "Enable full disk encryption on all devices (BitLocker/FileVault)",
            "Ensure automatic OS and software updates are enabled"
        ],
        "evidence_examples": [
            "Endpoint security policy",
            "MDM/GPO configuration screenshots",
            "Encryption status report across devices",
            "Patch compliance report"
        ],
        "tips": [
            "Windows: BitLocker + Windows Defender + WSUS/Intune covers the basics at low cost",
            "Mac: FileVault + built-in security + MDM profile is sufficient for most SMBs",
            "BYOD devices need minimum security standards — or don't allow them on the corporate network"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1-2 days"
    },
    {
        "control_id": "A.8.2",
        "summary": "Restrict and control privileged access rights (admin accounts) — these are the keys to the kingdom.",
        "implementation_steps": [
            "Identify all privileged accounts across systems",
            "Apply the principle of least privilege — separate admin and daily-use accounts",
            "Require MFA for all privileged access",
            "Review privileged access rights quarterly",
            "Log and monitor all privileged account usage"
        ],
        "evidence_examples": [
            "Privileged account inventory",
            "MFA configuration for admin accounts",
            "Quarterly privileged access review records",
            "Admin activity logs"
        ],
        "tips": [
            "IT admins should use a standard account for email/browsing and a separate admin account for system administration",
            "Never share admin passwords — use individual named accounts"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-6 hours"
    },
    {
        "control_id": "A.8.3",
        "summary": "Restrict access to information based on the access control policy — users should only see data they need for their job.",
        "implementation_steps": [
            "Implement role-based access control (RBAC) for critical systems",
            "Configure file share permissions based on need-to-know",
            "Restrict database access to authorized personnel only",
            "Review access configurations periodically"
        ],
        "evidence_examples": [
            "RBAC configuration documentation per system",
            "File share permission screenshots",
            "Access restriction configuration evidence"
        ],
        "tips": [
            "Start with file shares — most SMBs have overly permissive shared drives",
            "Use groups/roles: 'Finance Team' has access to finance folder, 'HR Team' to HR folder, etc."
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-6 hours"
    },
    {
        "control_id": "A.8.4",
        "summary": "Restrict access to source code to prevent unauthorized modifications and protect intellectual property.",
        "implementation_steps": [
            "Store source code in a version control system (Git) with access controls",
            "Restrict repository access to authorized developers only",
            "Implement branch protection and code review requirements",
            "Audit repository access regularly"
        ],
        "evidence_examples": [
            "Git repository access configuration screenshots",
            "Branch protection rules",
            "Code review/PR approval requirements configuration"
        ],
        "tips": [
            "If you don't develop software, document that this control is not applicable in your SoA",
            "GitHub/GitLab: enable branch protection on main branch, require pull request reviews"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
    {
        "control_id": "A.8.5",
        "summary": "Implement secure authentication mechanisms — MFA, strong passwords, account lockout.",
        "implementation_steps": [
            "Enable MFA on all systems that support it (email, cloud apps, VPN, admin consoles)",
            "Configure account lockout policies (lock after 5-10 failed attempts)",
            "Implement SSO (Single Sign-On) where possible",
            "Disable default and shared accounts"
        ],
        "evidence_examples": [
            "MFA configuration screenshots per system",
            "Account lockout policy configuration",
            "SSO setup documentation",
            "List of disabled default accounts"
        ],
        "tips": [
            "MFA priority: email first, then cloud admin consoles, then VPN, then everything else",
            "Hardware security keys (YubiKey) are the gold standard but authenticator apps are sufficient for most SMBs"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-6 hours"
    },
    {
        "control_id": "A.8.6",
        "summary": "Monitor and manage the capacity of your IT resources — don't let systems run out of storage, memory, or bandwidth.",
        "implementation_steps": [
            "Monitor disk space, CPU, memory, and bandwidth on critical systems",
            "Set up alerts for capacity thresholds (80% disk, etc.)",
            "Plan for capacity needs based on growth projections",
            "Document capacity management procedures"
        ],
        "evidence_examples": [
            "Capacity monitoring dashboard or reports",
            "Alert configuration screenshots",
            "Capacity planning document"
        ],
        "tips": [
            "Cloud services handle capacity automatically — document this as your capacity management strategy for those systems",
            "For on-premises: basic monitoring tools (free tier of Datadog, Zabbix, or Prometheus) are sufficient"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.8.7",
        "summary": "Protect all systems against malware — antivirus, anti-malware, endpoint detection.",
        "implementation_steps": [
            "Deploy antivirus/anti-malware on all endpoints and servers",
            "Ensure real-time protection and automatic updates are enabled",
            "Configure regular full system scans",
            "Implement email filtering for malicious attachments and links"
        ],
        "evidence_examples": [
            "Antivirus deployment report (all endpoints covered)",
            "AV configuration showing real-time protection and auto-updates",
            "Email filtering configuration",
            "Scan schedule and recent scan results"
        ],
        "tips": [
            "Windows Defender is included free and is adequate for most SMBs — just ensure it's enabled and updated",
            "Don't forget servers — they need protection too",
            "Email filtering (spam/phishing) prevents most malware from reaching users"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-4 hours"
    },
    {
        "control_id": "A.8.8",
        "summary": "Identify and fix technical vulnerabilities in your systems — patch management and vulnerability scanning.",
        "implementation_steps": [
            "Establish a patch management process (test, approve, deploy within defined timeframes)",
            "Enable automatic updates where possible (OS, browsers, productivity software)",
            "Subscribe to vendor security advisories for your critical software",
            "Consider periodic vulnerability scans (quarterly for critical systems)"
        ],
        "evidence_examples": [
            "Patch management policy and procedure",
            "Patch compliance reports",
            "Vulnerability scan results (if applicable)",
            "Vendor advisory subscription evidence"
        ],
        "tips": [
            "Prioritize: critical security patches within 7 days, high within 14 days, others within 30 days",
            "Automatic updates for endpoints is usually safe and the most practical approach for SMBs",
            "Free vulnerability scanners: OpenVAS, Nessus Essentials (16 IPs free)"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-6 hours setup + 2 hours/month"
    },
    {
        "control_id": "A.8.9",
        "summary": "Manage configurations of your systems consistently and securely — hardened baselines, no default passwords.",
        "implementation_steps": [
            "Define secure configuration baselines for key system types (servers, workstations, network devices)",
            "Change all default passwords on all systems and devices",
            "Disable unnecessary services and ports",
            "Document standard configurations and review periodically"
        ],
        "evidence_examples": [
            "Configuration baseline documents per system type",
            "Hardening checklist (completed)",
            "Evidence of default password changes",
            "Configuration review records"
        ],
        "tips": [
            "Start with CIS Benchmarks (free) — they provide specific hardening steps for every common OS and application",
            "The most common finding: default admin passwords on printers, routers, and switches"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1-2 days"
    },
    {
        "control_id": "A.8.10",
        "summary": "Ensure information is properly deleted when no longer needed — don't keep data longer than necessary.",
        "implementation_steps": [
            "Define data retention periods aligned with legal and business requirements",
            "Implement automated deletion where possible (email retention policies, log rotation)",
            "Establish manual deletion procedures for data not covered by automation",
            "Document and verify deletion processes"
        ],
        "evidence_examples": [
            "Data retention schedule",
            "Automated deletion configuration (email retention, log rotation)",
            "Deletion records or certificates"
        ],
        "tips": [
            "GDPR requires you to not keep personal data longer than necessary — define retention periods",
            "Don't forget: backups may contain data that was 'deleted' from live systems"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.8.11",
        "summary": "Mask sensitive data in non-production environments — don't use real customer data for testing.",
        "implementation_steps": [
            "Identify where production data is used in non-production environments",
            "Implement data masking/anonymization for test and development environments",
            "Define rules for when masking is required",
            "Verify masked data cannot be reversed to reveal original data"
        ],
        "evidence_examples": [
            "Data masking policy/procedure",
            "Evidence that test environments use masked data",
            "Data masking tool configuration or scripts"
        ],
        "tips": [
            "If you don't have separate test environments, document this in your SoA and explain how you test safely",
            "Simple approach: use synthetic test data generators instead of copying production data"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.8.12",
        "summary": "Prevent unauthorized data exfiltration — stop sensitive data from leaving your organization without authorization.",
        "implementation_steps": [
            "Identify channels through which data could leak (email, USB, cloud storage, printing)",
            "Implement controls for high-risk channels (email DLP, USB restriction, cloud access controls)",
            "Monitor for unusual data transfers",
            "Train employees on data handling rules"
        ],
        "evidence_examples": [
            "Data leakage prevention policy",
            "DLP tool configuration or email rules",
            "USB restriction policy/configuration",
            "Data transfer monitoring evidence"
        ],
        "tips": [
            "For most SMBs: restrict USB, control cloud sharing permissions, and use email transport rules to catch sensitive data",
            "Full DLP suites are expensive — start with built-in features of your email and cloud platform"
        ],
        "difficulty": "HARD",
        "estimated_effort": "1-2 days"
    },
    {
        "control_id": "A.8.13",
        "summary": "Back up your data regularly and test that you can actually restore from backups.",
        "implementation_steps": [
            "Define backup requirements per system (frequency, retention, location)",
            "Implement automated backups for all critical systems and data",
            "Store backups in a separate location (offsite or cloud)",
            "Test backup restoration at least quarterly"
        ],
        "evidence_examples": [
            "Backup policy with schedules and retention periods",
            "Backup job configuration and success/failure logs",
            "Backup restoration test records with results"
        ],
        "tips": [
            "Follow the 3-2-1 rule: 3 copies, 2 different media, 1 offsite",
            "Cloud services (Google Workspace, M365) have built-in backup — verify the retention settings",
            "The #1 backup mistake: never testing restoration. Schedule quarterly restore tests"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-6 hours"
    },
    {
        "control_id": "A.8.14",
        "summary": "Implement redundancy for critical systems to ensure availability — failover, clustering, redundant infrastructure.",
        "implementation_steps": [
            "Identify systems requiring high availability based on business impact",
            "Implement appropriate redundancy (redundant servers, failover, load balancing)",
            "For cloud services, configure across multiple availability zones if applicable",
            "Test failover mechanisms periodically"
        ],
        "evidence_examples": [
            "High availability architecture documentation",
            "Redundancy configuration evidence",
            "Failover test records"
        ],
        "tips": [
            "Cloud services (SaaS) already provide redundancy — document this in your risk treatment",
            "For on-premises critical systems: even a basic standby server reduces risk significantly",
            "If full redundancy isn't feasible, focus on fast recovery (good backups + documented procedures)"
        ],
        "difficulty": "HARD",
        "estimated_effort": "1-3 days"
    },
    {
        "control_id": "A.8.15",
        "summary": "Enable logging on all critical systems — you need audit trails to detect and investigate security events.",
        "implementation_steps": [
            "Enable audit logging on all critical systems (servers, applications, network devices)",
            "Define what events to log (logins, access changes, admin actions, failures)",
            "Centralize logs if possible (syslog server, SIEM, cloud logging)",
            "Protect logs from tampering and define retention periods"
        ],
        "evidence_examples": [
            "Logging policy defining what to log and retention periods",
            "Logging configuration screenshots per system",
            "Centralized log management setup (if applicable)",
            "Log review procedure"
        ],
        "tips": [
            "At minimum: log authentication events (success and failure) on all systems",
            "Cloud platforms (AWS, Azure, Google) have built-in logging — just enable it",
            "Free centralization options: Graylog, ELK stack community edition"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-8 hours"
    },
    {
        "control_id": "A.8.16",
        "summary": "Monitor your systems and networks for anomalies and potential security events — don't just log, actually look at the logs.",
        "implementation_steps": [
            "Define monitoring requirements and alert thresholds",
            "Set up alerts for critical security events (failed logins, privilege escalation, malware detection)",
            "Assign responsibility for monitoring and alert response",
            "Review monitoring effectiveness periodically"
        ],
        "evidence_examples": [
            "Monitoring and alerting configuration",
            "Alert response procedures",
            "Evidence of alert investigation records",
            "Monitoring review reports"
        ],
        "tips": [
            "Start with alerts you'll actually respond to — too many alerts leads to alert fatigue",
            "Priority alerts: multiple failed logins, new admin account creation, malware detection, after-hours access",
            "Many cloud services offer built-in alerting — use it before buying expensive SIEM tools"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-6 hours"
    },
    {
        "control_id": "A.8.17",
        "summary": "Synchronize clocks across all systems to the same time source — essential for correlating log events.",
        "implementation_steps": [
            "Configure NTP (Network Time Protocol) on all systems and devices",
            "Point all systems to the same authoritative time source",
            "Verify time synchronization is working correctly",
            "Document the time source and configuration"
        ],
        "evidence_examples": [
            "NTP configuration on servers and network devices",
            "Time synchronization verification screenshots",
            "Documentation of the authoritative time source used"
        ],
        "tips": [
            "Most operating systems sync to NTP by default — just verify it's working",
            "Use pool.ntp.org or your cloud provider's NTP service",
            "This is a quick win — usually already in place, just needs documentation"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1 hour"
    },
    {
        "control_id": "A.8.18",
        "summary": "Control the use of system utility programs that could override security controls — admin tools, system commands.",
        "implementation_steps": [
            "Identify privileged utility programs available on systems",
            "Restrict access to system utilities to authorized administrators only",
            "Log the use of privileged utilities",
            "Remove or disable unnecessary utilities"
        ],
        "evidence_examples": [
            "List of controlled utility programs",
            "Access restrictions on admin tools",
            "Utility usage logs"
        ],
        "tips": [
            "This is mainly about ensuring regular users can't run admin tools (PowerShell as admin, registry editor, etc.)",
            "On Windows: remove local admin rights from standard users — this alone prevents most issues"
        ],
        "difficulty": "EASY",
        "estimated_effort": "2-3 hours"
    },
    {
        "control_id": "A.8.19",
        "summary": "Control what software can be installed on company systems — prevent unauthorized or malicious software.",
        "implementation_steps": [
            "Define a software installation policy (who can install, approval process)",
            "Remove local admin rights to prevent unauthorized installs",
            "Maintain a list of approved software",
            "Consider application whitelisting for critical systems"
        ],
        "evidence_examples": [
            "Software installation policy",
            "Approved software list",
            "Local admin restriction configuration (GPO/MDM)",
            "Software audit reports"
        ],
        "tips": [
            "Removing local admin rights is the most effective and cheapest way to control software installation",
            "Allow a self-service catalog of approved apps for user convenience"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.8.20",
        "summary": "Secure your networks — firewalls, segmentation, secure configuration of network devices.",
        "implementation_steps": [
            "Implement and configure firewalls at network boundaries",
            "Change default passwords on all network devices (routers, switches, APs)",
            "Restrict network management access to authorized personnel",
            "Document your network architecture",
            "Review firewall rules periodically"
        ],
        "evidence_examples": [
            "Network architecture diagram",
            "Firewall configuration and rule set",
            "Evidence of default password changes on network devices",
            "Network security review records"
        ],
        "tips": [
            "Your ISP router's built-in firewall is a start, but consider a dedicated firewall for business use",
            "Wi-Fi: use WPA3 or WPA2-Enterprise, never WEP or open networks"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-8 hours"
    },
    {
        "control_id": "A.8.21",
        "summary": "Secure network services — manage service level agreements, authentication, and encryption for network services.",
        "implementation_steps": [
            "Identify all network services in use (DNS, DHCP, email, web hosting, VPN)",
            "Ensure network services use secure protocols (TLS, SSH, not plain HTTP/FTP/Telnet)",
            "Include security requirements in ISP/network service contracts",
            "Monitor network service availability and security"
        ],
        "evidence_examples": [
            "Network services inventory",
            "Secure protocol configuration evidence (HTTPS, SSH)",
            "Network service contracts with security clauses"
        ],
        "tips": [
            "Quick check: verify all internal tools use HTTPS, SSH instead of Telnet, SFTP instead of FTP",
            "Most cloud-based network services (DNS, email) handle security for you — verify their configuration"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.8.22",
        "summary": "Segregate your network into zones — separate guest Wi-Fi from internal network, isolate sensitive systems.",
        "implementation_steps": [
            "Create separate network segments (VLANs) for different trust levels",
            "Isolate guest Wi-Fi from the corporate network",
            "Separate servers/infrastructure from user networks",
            "Implement firewall rules between segments"
        ],
        "evidence_examples": [
            "Network segmentation diagram showing VLANs/zones",
            "Firewall rules between network segments",
            "Guest Wi-Fi isolation configuration"
        ],
        "tips": [
            "At minimum: separate guest Wi-Fi from internal network — most routers support this",
            "VLANs are supported by most business-grade switches and are straightforward to configure",
            "For cloud workloads, use VPCs and security groups for segmentation"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-8 hours"
    },
    {
        "control_id": "A.8.23",
        "summary": "Filter web access to block malicious or inappropriate websites — protect against web-based threats.",
        "implementation_steps": [
            "Implement web filtering (DNS-based, proxy, or endpoint)",
            "Block known malicious website categories",
            "Define an acceptable web use policy",
            "Monitor and review web filtering logs periodically"
        ],
        "evidence_examples": [
            "Web filtering configuration",
            "Blocked category list",
            "Web filtering logs or reports"
        ],
        "tips": [
            "DNS-based filtering (Cloudflare Gateway free tier, OpenDNS) is the easiest to deploy — no software needed",
            "Block categories: malware, phishing, command-and-control — you don't need to block social media"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
    {
        "control_id": "A.8.24",
        "summary": "Use cryptography to protect information confidentiality, integrity, and authenticity — encryption, hashing, digital signatures.",
        "implementation_steps": [
            "Define a cryptography policy (when to encrypt, which algorithms, key management)",
            "Ensure encryption is used for data at rest (disk encryption) and in transit (TLS)",
            "Implement proper key management (generation, storage, rotation, destruction)",
            "Use current, strong algorithms (AES-256, RSA-2048+, SHA-256+)"
        ],
        "evidence_examples": [
            "Cryptography policy document",
            "Encryption configuration evidence (TLS certificates, disk encryption status)",
            "Key management procedures"
        ],
        "tips": [
            "For most SMBs: full disk encryption + HTTPS everywhere + encrypted email for sensitive data covers 90% of needs",
            "Don't invent your own crypto — use standard libraries and protocols",
            "Let's Encrypt provides free TLS certificates"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.8.25",
        "summary": "Integrate security into your software development lifecycle — secure by design, not as an afterthought.",
        "implementation_steps": [
            "Define secure development guidelines for your team",
            "Include security requirements in development planning",
            "Implement code review with security focus",
            "Perform security testing before deployment"
        ],
        "evidence_examples": [
            "Secure SDLC procedure or guidelines document",
            "Code review records with security checklist",
            "Security testing results (SAST, DAST, or manual)"
        ],
        "tips": [
            "If you don't develop software, mark this as not applicable in your SoA",
            "Start with OWASP Top 10 as your baseline security requirements",
            "Free SAST tools: SonarQube community, GitHub CodeQL, Semgrep"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "1-2 days"
    },
    {
        "control_id": "A.8.26",
        "summary": "Define security requirements for applications — authentication, authorization, input validation, session management.",
        "implementation_steps": [
            "Define standard security requirements for all applications (based on OWASP)",
            "Include security requirements in application specifications",
            "Verify security requirements during testing",
            "Document security architecture of critical applications"
        ],
        "evidence_examples": [
            "Application security requirements checklist",
            "Security specifications in project/application documentation",
            "Security verification test results"
        ],
        "tips": [
            "Use OWASP ASVS (Application Security Verification Standard) as a reference for application security requirements",
            "If you buy software instead of building it, evaluate vendor security claims before purchasing"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.8.27",
        "summary": "Apply secure architecture and engineering principles when designing and building systems — defense in depth, fail-secure, zero trust.",
        "implementation_steps": [
            "Define secure architecture principles for your organization",
            "Apply defense-in-depth (multiple layers of security)",
            "Design systems to fail securely (deny by default)",
            "Document architecture decisions and security rationale"
        ],
        "evidence_examples": [
            "Secure architecture principles document",
            "System architecture diagrams showing security layers",
            "Architecture review records for new systems"
        ],
        "tips": [
            "Defense in depth: don't rely on a single control. Firewall + antivirus + patching + training = layered security",
            "For SMBs: document your key architectural decisions and why they're secure"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.8.28",
        "summary": "Write secure code — follow secure coding practices to prevent vulnerabilities like injection, XSS, and buffer overflows.",
        "implementation_steps": [
            "Adopt secure coding standards (OWASP, CERT)",
            "Train developers on secure coding practices",
            "Use static analysis tools to catch common vulnerabilities",
            "Implement mandatory code reviews with security focus"
        ],
        "evidence_examples": [
            "Secure coding guidelines document",
            "Developer security training records",
            "Static analysis tool configuration and scan results",
            "Code review records showing security checks"
        ],
        "tips": [
            "If you don't develop software, mark this as not applicable in your SoA",
            "OWASP Top 10 training for developers is essential — free resources available at owasp.org",
            "Integrate SAST tools into your CI/CD pipeline for automatic checks"
        ],
        "difficulty": "HARD",
        "estimated_effort": "1-2 days (guidelines + tooling setup)"
    },
    {
        "control_id": "A.8.29",
        "summary": "Test security during development and before accepting new systems — don't deploy untested code.",
        "implementation_steps": [
            "Define security testing requirements for new developments and changes",
            "Perform security testing (SAST, DAST, penetration testing) before deployment",
            "Include security acceptance criteria in deployment checklists",
            "Document test results and remediation of findings"
        ],
        "evidence_examples": [
            "Security testing procedure",
            "Test results (scan reports, pen test reports)",
            "Deployment security checklist",
            "Remediation records for findings"
        ],
        "tips": [
            "For critical applications, consider an annual penetration test — costs 2000-5000 EUR for a small application",
            "OWASP ZAP is a free DAST tool suitable for basic web application testing"
        ],
        "difficulty": "HARD",
        "estimated_effort": "1-3 days"
    },
    {
        "control_id": "A.8.30",
        "summary": "Manage security when development is outsourced — ensure your vendors follow your security requirements.",
        "implementation_steps": [
            "Include security requirements in outsourced development contracts",
            "Require secure coding practices and security testing from vendors",
            "Review and test vendor deliverables for security before acceptance",
            "Retain rights to audit vendor security practices"
        ],
        "evidence_examples": [
            "Outsourced development contracts with security clauses",
            "Vendor security assessment records",
            "Security testing results for vendor deliverables",
            "Code review records for outsourced code"
        ],
        "tips": [
            "If you outsource development, require the vendor to fix security vulnerabilities at no extra cost",
            "Ask vendors for their secure SDLC documentation before engaging them"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.8.31",
        "summary": "Keep development, testing, and production environments separate — a bug in dev shouldn't crash production.",
        "implementation_steps": [
            "Separate development, testing, and production environments",
            "Implement access controls between environments (devs shouldn't have prod access by default)",
            "Don't use production data in dev/test without masking",
            "Document environment separation and promotion procedures"
        ],
        "evidence_examples": [
            "Environment architecture showing separation",
            "Access control configuration per environment",
            "Data masking procedures for non-production environments",
            "Deployment/promotion procedures"
        ],
        "tips": [
            "If you can't afford 3 separate environments, at least separate production from everything else",
            "Cloud makes this easier — spin up test environments on demand and destroy them after use"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "4-8 hours"
    },
    {
        "control_id": "A.8.32",
        "summary": "Manage changes to systems and software through a formal change management process — no cowboy coding in production.",
        "implementation_steps": [
            "Define a change management procedure (request, review, approve, implement, verify)",
            "Classify changes by risk level (standard, normal, emergency)",
            "Require testing and approval before production deployment",
            "Maintain a change log and review changes periodically"
        ],
        "evidence_examples": [
            "Change management procedure document",
            "Change request/approval records (tickets, emails)",
            "Change log/register",
            "Post-change review records"
        ],
        "tips": [
            "Use your existing ticketing system for change requests — no need for a dedicated ITSM tool",
            "For small teams: even a shared spreadsheet tracking who changed what, when, and why is a valid control",
            "Emergency changes still need retrospective approval and documentation"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "3-4 hours"
    },
    {
        "control_id": "A.8.33",
        "summary": "Protect test data — especially if you use copies of production data for testing, ensure it's masked or synthetic.",
        "implementation_steps": [
            "Define rules for test data usage (prefer synthetic over production copies)",
            "If production data must be used, implement masking/anonymization",
            "Protect test data with same controls as the original sensitivity level",
            "Delete test data when no longer needed"
        ],
        "evidence_examples": [
            "Test data management policy",
            "Evidence of data masking for test environments",
            "Synthetic test data generation procedures",
            "Test data disposal records"
        ],
        "tips": [
            "Tools like Faker (Python/JS) can generate realistic synthetic test data for free",
            "If your test environment is also your dev environment (common in SMBs), this makes masking even more important"
        ],
        "difficulty": "MEDIUM",
        "estimated_effort": "2-4 hours"
    },
    {
        "control_id": "A.8.34",
        "summary": "Protect production systems during audit testing — ensure security assessments don't accidentally disrupt business operations.",
        "implementation_steps": [
            "Plan audit tests carefully to minimize disruption",
            "Agree on scope, timing, and methods before testing begins",
            "Perform invasive tests (pen tests) only with formal authorization",
            "Protect audit tools and results as sensitive information"
        ],
        "evidence_examples": [
            "Audit testing authorization/scope documents",
            "Testing schedule agreed with stakeholders",
            "Post-test reports confirming no disruption occurred",
            "Secure handling of audit tools and results"
        ],
        "tips": [
            "Never run penetration tests without written authorization from system owners",
            "Schedule invasive tests outside business hours when possible",
            "This control is especially relevant during your Stage 1 and Stage 2 certification audits"
        ],
        "difficulty": "EASY",
        "estimated_effort": "1-2 hours"
    },
]
