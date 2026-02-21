"""
Gap Insights engine — rule-based + optional AI enhancement.

Analyzes real ISMS data to generate prioritized recommendations,
quick wins, and risk areas for ISO 27001 certification readiness.
"""

from __future__ import annotations

import logging
from typing import Optional
from datetime import datetime, timezone, timedelta

from sqlalchemy.orm import Session
from sqlalchemy import func as sqlfunc

import models
from config import settings
from runtime_settings import get_setting

logger = logging.getLogger(__name__)


# ── Priority levels ──────────────────────────────────────────────────

PRIORITY_CRITICAL = "critical"
PRIORITY_HIGH = "high"
PRIORITY_MEDIUM = "medium"
PRIORITY_LOW = "low"


# ── Insight categories ───────────────────────────────────────────────

CAT_DOCUMENTATION = "documentation"
CAT_CONTROLS = "controls"
CAT_RISKS = "risks"
CAT_EVIDENCE = "evidence"
CAT_AUDIT = "audit"
CAT_PEOPLE = "people"
CAT_QUICK_WIN = "quick_win"


# ── Data collection ──────────────────────────────────────────────────

def _collect_isms_data(db: Session) -> dict:
    """Gather all relevant ISMS metrics from the database."""
    now = datetime.now(timezone.utc)

    # Controls
    total_controls = db.query(models.Control).count()
    controls_by_status = {}
    for status in models.ControlStatus:
        count = db.query(models.Control).filter(models.Control.status == status).count()
        controls_by_status[status.value] = count

    # Risks
    total_risks = db.query(models.Risk).count()
    critical_risks = db.query(models.Risk).filter(models.Risk.risk_level >= 20).count()
    high_risks = db.query(models.Risk).filter(models.Risk.risk_level >= 15, models.Risk.risk_level < 20).count()
    risks_without_treatment = db.query(models.Risk).filter(
        models.Risk.treatment_option == models.TreatmentOption.TBD
    ).count()
    risks_overdue_review = db.query(models.Risk).filter(
        models.Risk.next_review_date != None,
        models.Risk.next_review_date < now
    ).count()

    # Documents
    total_documents = db.query(models.Document).count()
    docs_by_status = {}
    for status in models.DocumentStatus:
        count = db.query(models.Document).filter(models.Document.status == status).count()
        docs_by_status[status.value] = count

    # Evidence
    total_evidence = db.query(models.Evidence).count()
    controls_with_evidence = db.query(
        sqlfunc.count(sqlfunc.distinct(models.Evidence.control_id))
    ).scalar() or 0
    expired_evidence = db.query(models.Evidence).filter(
        models.Evidence.valid_until != None,
        models.Evidence.valid_until < now
    ).count()

    # SoA
    soa_entries = db.query(models.SoAEntry).all()
    soa_total = len(soa_entries)
    soa_applicable = sum(1 for e in soa_entries if e.is_applicable)
    soa_not_applicable = sum(1 for e in soa_entries if not e.is_applicable)
    soa_without_justification = sum(
        1 for e in soa_entries
        if not e.is_applicable and (not e.justification or len((e.justification or "").strip()) < 5)
    )
    soa_applicable_with_details = sum(
        1 for e in soa_entries
        if e.is_applicable and e.implementation_details and len((e.implementation_details or "").strip()) > 10
    )

    # Audits
    total_audits = db.query(models.Audit).count()
    completed_audits = db.query(models.Audit).filter(
        models.Audit.status.in_([models.AuditStatus.COMPLETED, models.AuditStatus.CLOSED])
    ).count()
    open_findings = db.query(models.AuditFinding).filter(
        models.AuditFinding.status != models.FindingStatus.CLOSED
    ).count()

    # Non-Conformities
    total_ncs = db.query(models.NonConformity).count()
    open_ncs = db.query(models.NonConformity).filter(
        models.NonConformity.status.in_(["OPEN", "INVESTIGATION", "ACTION_PLANNED", "ACTION_IMPLEMENTED"])
    ).count()
    major_ncs = db.query(models.NonConformity).filter(
        models.NonConformity.severity == models.NCSeverity.MAJOR,
        models.NonConformity.status != models.NCStatus.CLOSED
    ).count()

    # Management Reviews
    total_reviews = db.query(models.ManagementReview).count()

    # Assets & People
    total_assets = db.query(models.Asset).count()
    total_people = db.query(models.Person).count()

    return {
        "total_controls": total_controls,
        "controls_by_status": controls_by_status,
        "total_risks": total_risks,
        "critical_risks": critical_risks,
        "high_risks": high_risks,
        "risks_without_treatment": risks_without_treatment,
        "risks_overdue_review": risks_overdue_review,
        "total_documents": total_documents,
        "docs_by_status": docs_by_status,
        "total_evidence": total_evidence,
        "controls_with_evidence": controls_with_evidence,
        "expired_evidence": expired_evidence,
        "soa_total": soa_total,
        "soa_applicable": soa_applicable,
        "soa_not_applicable": soa_not_applicable,
        "soa_without_justification": soa_without_justification,
        "soa_applicable_with_details": soa_applicable_with_details,
        "total_audits": total_audits,
        "completed_audits": completed_audits,
        "open_findings": open_findings,
        "total_ncs": total_ncs,
        "open_ncs": open_ncs,
        "major_ncs": major_ncs,
        "total_reviews": total_reviews,
        "total_assets": total_assets,
        "total_people": total_people,
    }


# ── Rule-based insight generation ────────────────────────────────────

def _generate_insights(data: dict) -> dict:
    """Analyze ISMS data and produce categorized, prioritized insights."""
    insights: list[dict] = []
    quick_wins: list[dict] = []
    risk_areas: list[dict] = []

    total_controls = data["total_controls"]
    cbs = data["controls_by_status"]

    # ── Controls Analysis ────────────────────────────────────────

    implemented = cbs.get("IMPLEMENTED", 0) + cbs.get("TESTED", 0) + cbs.get("VERIFIED", 0)
    not_started = cbs.get("NOT_STARTED", 0)
    impl_pct = round(implemented / total_controls * 100, 1) if total_controls else 0

    if impl_pct < 30:
        insights.append({
            "category": CAT_CONTROLS,
            "priority": PRIORITY_CRITICAL,
            "title": "Implementazione controlli molto bassa",
            "description": f"Solo {impl_pct}% dei controlli e' implementato ({implemented}/{total_controls}). "
                          f"Per la certificazione e' necessario implementare almeno i controlli applicabili.",
            "action": "Inizia dai controlli organizzativi (A.5) — sono i fondamentali e spesso i piu' semplici.",
        })
    elif impl_pct < 60:
        insights.append({
            "category": CAT_CONTROLS,
            "priority": PRIORITY_HIGH,
            "title": "Implementazione controlli in corso",
            "description": f"{impl_pct}% dei controlli implementato. Buon progresso ma serve accelerare.",
            "action": f"Concentrati sui {not_started} controlli ancora in NOT_STARTED.",
        })
    elif impl_pct < 80:
        insights.append({
            "category": CAT_CONTROLS,
            "priority": PRIORITY_MEDIUM,
            "title": "Buon livello di implementazione controlli",
            "description": f"{impl_pct}% dei controlli implementato. Vicino all'obiettivo.",
            "action": "Porta i controlli rimanenti almeno allo stato IMPLEMENTED e inizia il testing.",
        })

    # ── Risks Analysis ───────────────────────────────────────────

    if data["critical_risks"] > 0:
        risk_areas.append({
            "category": CAT_RISKS,
            "priority": PRIORITY_CRITICAL,
            "title": f"{data['critical_risks']} rischi critici (score >= 20)",
            "description": "I rischi critici richiedono attenzione immediata e un piano di trattamento urgente.",
            "action": "Definisci immediatamente il trattamento per ogni rischio critico.",
        })

    if data["risks_without_treatment"] > 0:
        prio = PRIORITY_HIGH if data["risks_without_treatment"] > 3 else PRIORITY_MEDIUM
        insights.append({
            "category": CAT_RISKS,
            "priority": prio,
            "title": f"{data['risks_without_treatment']} rischi senza trattamento definito",
            "description": "Ogni rischio identificato deve avere un'opzione di trattamento scelta (Mitigare, Accettare, Trasferire, Evitare).",
            "action": "Apri ogni rischio con trattamento 'TBD' e seleziona la strategia appropriata.",
        })

    if data["risks_overdue_review"] > 0:
        insights.append({
            "category": CAT_RISKS,
            "priority": PRIORITY_MEDIUM,
            "title": f"{data['risks_overdue_review']} rischi con revisione scaduta",
            "description": "I rischi devono essere rivisti periodicamente per mantenere la valutazione aggiornata.",
            "action": "Effettua la revisione dei rischi scaduti dalla pagina Rischi.",
        })

    if data["total_risks"] == 0:
        risk_areas.append({
            "category": CAT_RISKS,
            "priority": PRIORITY_CRITICAL,
            "title": "Nessun rischio identificato",
            "description": "Il risk assessment e' il cuore dell'ISO 27001 (clausola 6.1.2). Senza rischi identificati la certificazione non e' possibile.",
            "action": "Identifica almeno i rischi principali per i tuoi asset critici.",
        })

    # ── Documents Analysis ───────────────────────────────────────

    dbs = data["docs_by_status"]
    draft_docs = dbs.get("DRAFT", 0)
    approved_docs = dbs.get("APPROVED", 0) + dbs.get("PUBLISHED", 0)

    if data["total_documents"] == 0:
        risk_areas.append({
            "category": CAT_DOCUMENTATION,
            "priority": PRIORITY_CRITICAL,
            "title": "Nessun documento nel sistema",
            "description": "L'ISO 27001 richiede documentazione obbligatoria: policy di sicurezza, SoA, procedure di risk assessment, piano di trattamento rischi.",
            "action": "Usa il Policy Drafter per generare le policy fondamentali partendo dai template.",
        })
    elif draft_docs > 0 and approved_docs == 0:
        insights.append({
            "category": CAT_DOCUMENTATION,
            "priority": PRIORITY_HIGH,
            "title": f"{draft_docs} documenti in bozza, nessuno approvato",
            "description": "I documenti devono passare attraverso il ciclo di approvazione per essere validi per l'audit.",
            "action": "Avvia il processo di revisione e approvazione dei documenti in bozza.",
        })
    elif draft_docs > approved_docs:
        insights.append({
            "category": CAT_DOCUMENTATION,
            "priority": PRIORITY_MEDIUM,
            "title": f"{draft_docs} documenti ancora in bozza",
            "description": "Diversi documenti necessitano ancora di approvazione.",
            "action": "Pianifica sessioni di revisione per i documenti in bozza.",
        })

    # ── Evidence Analysis ────────────────────────────────────────

    evidence_coverage = round(
        data["controls_with_evidence"] / total_controls * 100, 1
    ) if total_controls else 0

    if evidence_coverage < 20:
        insights.append({
            "category": CAT_EVIDENCE,
            "priority": PRIORITY_HIGH,
            "title": f"Copertura evidenze molto bassa ({evidence_coverage}%)",
            "description": f"Solo {data['controls_with_evidence']}/{total_controls} controlli hanno almeno un'evidenza. "
                          f"L'auditor si aspetta evidenze per ogni controllo applicabile.",
            "action": "Inizia caricando evidenze per i controlli gia' implementati.",
        })
    elif evidence_coverage < 50:
        insights.append({
            "category": CAT_EVIDENCE,
            "priority": PRIORITY_MEDIUM,
            "title": f"Copertura evidenze al {evidence_coverage}%",
            "description": f"{data['controls_with_evidence']}/{total_controls} controlli con evidenze. Serve migliorare.",
            "action": "Continua a caricare evidenze, prioritizzando i controlli applicabili nella SoA.",
        })

    if data["expired_evidence"] > 0:
        quick_wins.append({
            "category": CAT_EVIDENCE,
            "priority": PRIORITY_MEDIUM,
            "title": f"{data['expired_evidence']} evidenze scadute da rinnovare",
            "description": "Evidenze con data di validita' superata non sono accettabili per l'audit.",
            "action": "Aggiorna o sostituisci le evidenze scadute.",
        })

    # ── SoA Analysis ─────────────────────────────────────────────

    soa_completion = round(
        data["soa_total"] / total_controls * 100, 1
    ) if total_controls else 0

    if data["soa_total"] == 0:
        risk_areas.append({
            "category": CAT_CONTROLS,
            "priority": PRIORITY_CRITICAL,
            "title": "Statement of Applicability (SoA) non compilata",
            "description": "La SoA e' un documento obbligatorio (clausola 6.1.3 d). Deve indicare per ogni controllo se e' applicabile e perche'.",
            "action": "Vai alla pagina SoA e compila la dichiarazione per ogni controllo.",
        })
    elif data["soa_without_justification"] > 0:
        insights.append({
            "category": CAT_CONTROLS,
            "priority": PRIORITY_HIGH,
            "title": f"{data['soa_without_justification']} controlli esclusi senza giustificazione",
            "description": "Ogni controllo non applicabile DEVE avere una giustificazione documentata — l'auditor la verifichera'.",
            "action": "Aggiungi la giustificazione per ogni controllo escluso nella SoA.",
        })
        quick_wins.append({
            "category": CAT_CONTROLS,
            "priority": PRIORITY_HIGH,
            "title": "Completa le giustificazioni SoA mancanti",
            "description": f"{data['soa_without_justification']} controlli esclusi senza motivo documentato.",
            "action": "Basta aggiungere una breve giustificazione per ogni esclusione nella SoA.",
        })

    # ── Audit & NC Analysis ──────────────────────────────────────

    if data["total_audits"] == 0:
        insights.append({
            "category": CAT_AUDIT,
            "priority": PRIORITY_HIGH,
            "title": "Nessun audit interno condotto",
            "description": "L'audit interno e' obbligatorio (clausola 9.2). Devi condurre almeno un audit completo prima della certificazione.",
            "action": "Pianifica e conduci un audit interno del tuo ISMS.",
        })

    if data["major_ncs"] > 0:
        risk_areas.append({
            "category": CAT_AUDIT,
            "priority": PRIORITY_CRITICAL,
            "title": f"{data['major_ncs']} non-conformita' maggiori aperte",
            "description": "Le NC maggiori possono impedire la certificazione. Devono essere risolte con urgenza.",
            "action": "Avvia l'investigazione e l'azione correttiva per ogni NC maggiore.",
        })
    elif data["open_ncs"] > 0:
        insights.append({
            "category": CAT_AUDIT,
            "priority": PRIORITY_MEDIUM,
            "title": f"{data['open_ncs']} non-conformita' aperte",
            "description": "Tutte le NC devono essere gestite con azioni correttive tracciate.",
            "action": "Rivedi le NC aperte e avanza il workflow di risoluzione.",
        })

    # ── Management Review ────────────────────────────────────────

    if data["total_reviews"] == 0:
        insights.append({
            "category": CAT_AUDIT,
            "priority": PRIORITY_HIGH,
            "title": "Nessun riesame della direzione condotto",
            "description": "Il riesame della direzione e' obbligatorio (clausola 9.3). Almeno uno prima dell'audit di certificazione.",
            "action": "Crea un riesame della direzione dalla pagina Management Reviews.",
        })

    # ── Quick Wins ───────────────────────────────────────────────

    if data["total_assets"] > 0 and data["total_risks"] == 0:
        quick_wins.append({
            "category": CAT_RISKS,
            "priority": PRIORITY_HIGH,
            "title": "Hai asset ma nessun rischio — inizia il risk assessment",
            "description": f"Hai {data['total_assets']} asset nel sistema. Identifica le minacce per ognuno.",
            "action": "Crea rischi per i tuoi asset critici usando il suggeritore AI.",
        })

    if not_started > 0 and not_started < 10:
        quick_wins.append({
            "category": CAT_CONTROLS,
            "priority": PRIORITY_MEDIUM,
            "title": f"Solo {not_started} controlli da avviare",
            "description": "Sei vicino ad aver avviato tutti i controlli. Un ultimo sforzo!",
            "action": "Porta i controlli rimanenti almeno allo stato PLANNED.",
        })

    # ── Overall Assessment ───────────────────────────────────────

    # Calculate a rough readiness score
    scores = []
    if total_controls > 0:
        scores.append(implemented / total_controls)
    if total_controls > 0:
        scores.append(data["controls_with_evidence"] / total_controls)
    if data["total_documents"] > 0:
        scores.append(approved_docs / data["total_documents"])
    if data["total_risks"] > 0:
        treated = data["total_risks"] - data["risks_without_treatment"]
        scores.append(treated / data["total_risks"])

    overall_score = round(sum(scores) / len(scores) * 100, 1) if scores else 0

    # Determine overall narrative
    if overall_score < 25:
        overall_narrative = (
            "Il tuo ISMS e' in fase iniziale. C'e' molto lavoro da fare, ma non scoraggiarti — "
            "ogni PMI parte da qui. Concentrati sulle priorita' critiche evidenziate sotto."
        )
        readiness_level = "Iniziale"
    elif overall_score < 50:
        overall_narrative = (
            "Il tuo ISMS sta prendendo forma. Hai fatto progressi ma restano aree importanti "
            "da completare prima di poter affrontare un audit di certificazione."
        )
        readiness_level = "In sviluppo"
    elif overall_score < 75:
        overall_narrative = (
            "Buon progresso! Il tuo ISMS copre molti aspetti fondamentali. "
            "Concentrati sulle aree di rischio e sui quick win per raggiungere la prontezza per l'audit."
        )
        readiness_level = "Avanzato"
    else:
        overall_narrative = (
            "Ottimo lavoro! Il tuo ISMS e' ad un buon livello di maturita'. "
            "Completa le ultime attivita' e prepara la documentazione per l'audit di certificazione."
        )
        readiness_level = "Pronto per audit"

    return {
        "overall_score": overall_score,
        "readiness_level": readiness_level,
        "narrative": overall_narrative,
        "insights": sorted(insights, key=lambda x: _priority_order(x["priority"])),
        "quick_wins": quick_wins,
        "risk_areas": sorted(risk_areas, key=lambda x: _priority_order(x["priority"])),
        "data_summary": {
            "controls_implemented_pct": impl_pct,
            "evidence_coverage_pct": evidence_coverage,
            "total_risks": data["total_risks"],
            "risks_untreated": data["risks_without_treatment"],
            "documents_approved": approved_docs,
            "open_ncs": data["open_ncs"],
            "audits_completed": data["completed_audits"],
            "management_reviews": data["total_reviews"],
        },
    }


def _priority_order(priority: str) -> int:
    return {
        PRIORITY_CRITICAL: 0,
        PRIORITY_HIGH: 1,
        PRIORITY_MEDIUM: 2,
        PRIORITY_LOW: 3,
    }.get(priority, 4)


# ── AI-enhanced insights (optional) ─────────────────────────────────

def _is_ai_available() -> bool:
    return bool(get_setting("openai_api_key"))


async def _enhance_insights_with_ai(base_insights: dict) -> dict:
    """Use OpenAI to enhance the narrative and add industry-specific insights."""
    if not _is_ai_available():
        return base_insights

    try:
        from openai import AsyncOpenAI
        import json

        client = AsyncOpenAI(api_key=get_setting("openai_api_key"))

        summary = base_insights["data_summary"]

        system_prompt = (
            "Sei un consulente ISO 27001 esperto per PMI italiane. "
            "Analizza i dati ISMS forniti e migliora la narrativa di assessment. "
            "Rispondi in JSON con: {\"narrative\": \"...\", \"additional_insights\": [{\"title\": \"...\", \"description\": \"...\", \"action\": \"...\", \"priority\": \"high|medium|low\"}]}. "
            "Max 3 insight aggiuntivi, molto pratici e specifici per PMI. Tutto in italiano."
        )

        user_prompt = (
            f"Dati ISMS attuali:\n"
            f"- Controlli implementati: {summary['controls_implemented_pct']}%\n"
            f"- Copertura evidenze: {summary['evidence_coverage_pct']}%\n"
            f"- Rischi totali: {summary['total_risks']} (non trattati: {summary['risks_untreated']})\n"
            f"- Documenti approvati: {summary['documents_approved']}\n"
            f"- NC aperte: {summary['open_ncs']}\n"
            f"- Audit completati: {summary['audits_completed']}\n"
            f"- Riesami direzione: {summary['management_reviews']}\n\n"
            f"Livello attuale: {base_insights['readiness_level']} ({base_insights['overall_score']}%)\n"
            f"Narrativa attuale: {base_insights['narrative']}"
        )

        response = await client.chat.completions.create(
            model=get_setting("openai_model", "gpt-4o-mini"),
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.4,
            max_tokens=1024,
            response_format={"type": "json_object"},
        )

        result_text = response.choices[0].message.content
        if result_text:
            ai_result = json.loads(result_text)
            if "narrative" in ai_result:
                base_insights["narrative"] = ai_result["narrative"]
            if "additional_insights" in ai_result:
                for item in ai_result["additional_insights"]:
                    base_insights["insights"].append({
                        "category": "ai_suggestion",
                        "priority": item.get("priority", PRIORITY_MEDIUM),
                        "title": item["title"],
                        "description": item.get("description", ""),
                        "action": item.get("action", ""),
                    })

        return base_insights

    except Exception as e:
        logger.error(f"AI gap insight enhancement failed: {e}")
        return base_insights


# ── Public API ───────────────────────────────────────────────────────

async def generate_gap_insights(
    db: Session,
    use_ai: bool = False,
) -> dict:
    """Generate comprehensive gap insights from real ISMS data.

    Returns dict with: overall_score, readiness_level, narrative,
    insights, quick_wins, risk_areas, data_summary, ai_enhanced, ai_available.
    """
    # Step 1: Collect data
    data = _collect_isms_data(db)

    # Step 2: Generate rule-based insights
    result = _generate_insights(data)

    # Step 3: Optionally enhance with AI
    ai_enhanced = False
    if use_ai and _is_ai_available():
        enhanced = await _enhance_insights_with_ai(result)
        ai_enhanced = True
        result = enhanced

    result["ai_enhanced"] = ai_enhanced
    result["ai_available"] = _is_ai_available()

    return result
