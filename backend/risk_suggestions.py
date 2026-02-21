"""
Risk suggestion knowledge base — rule-based + optional AI enhancement.

Provides threat, vulnerability, and treatment suggestions based on
asset type and risk category context. Follows the hybrid approach:
- Smart knowledge base (always available)
- OpenAI enhancement (optional, when API key configured)
"""

from __future__ import annotations

import logging
import random
from typing import Optional

from config import settings
from runtime_settings import get_setting

logger = logging.getLogger(__name__)


# ── Knowledge base: threats & vulnerabilities per asset type ─────────

ASSET_THREAT_DB: dict[str, dict] = {
    "DATA": {
        "threats": [
            "Accesso non autorizzato ai dati sensibili",
            "Esfiltrazione di dati tramite insider malintenzionato",
            "Perdita di dati per guasto hardware o errore umano",
            "Intercettazione dati in transito (man-in-the-middle)",
            "Cancellazione accidentale di dati critici",
            "Ransomware con cifratura dei dati aziendali",
            "Violazione dei dati personali (data breach GDPR)",
            "Corruzione dei dati per malware o errore software",
        ],
        "vulnerabilities": [
            "Dati sensibili non cifrati a riposo (at rest)",
            "Mancanza di classificazione delle informazioni",
            "Backup assenti, incompleti o non testati",
            "Controllo degli accessi inadeguato (permessi troppo ampi)",
            "Assenza di log di accesso ai dati sensibili",
            "Nessuna policy di data retention definita",
            "Trasferimento dati su canali non sicuri (HTTP, email non cifrata)",
            "Mancanza di DLP (Data Loss Prevention)",
        ],
        "controls": ["A.5.12", "A.5.13", "A.5.14", "A.5.33", "A.5.34", "A.8.10", "A.8.11", "A.8.12", "A.8.24"],
        "treatment_tips": [
            "Implementare cifratura dei dati a riposo e in transito",
            "Definire e applicare una policy di classificazione delle informazioni",
            "Configurare backup automatici con test di ripristino periodici",
            "Applicare il principio del privilegio minimo per gli accessi ai dati",
        ],
    },
    "HARDWARE": {
        "threats": [
            "Furto o smarrimento di dispositivi (laptop, smartphone)",
            "Guasto hardware critico senza ridondanza",
            "Accesso fisico non autorizzato ai server",
            "Danno da eventi ambientali (incendio, allagamento, calore)",
            "Obsolescenza hardware con fine supporto vendor",
            "Manomissione fisica di dispositivi",
            "Interruzione alimentazione elettrica prolungata",
        ],
        "vulnerabilities": [
            "Assenza di inventario aggiornato dei dispositivi",
            "Mancanza di cifratura disco su dispositivi portatili",
            "Nessun controllo accesso fisico alla sala server",
            "Assenza di UPS o generatore di backup",
            "Manutenzione hardware non pianificata",
            "Dispositivi senza protezione endpoint (antivirus/EDR)",
            "BIOS/firmware non aggiornati",
        ],
        "controls": ["A.7.1", "A.7.2", "A.7.3", "A.7.4", "A.7.5", "A.7.8", "A.7.9", "A.7.10", "A.7.11", "A.7.12", "A.8.1"],
        "treatment_tips": [
            "Implementare cifratura full-disk su tutti i dispositivi portatili",
            "Configurare controllo accessi fisici con badge/log alla sala server",
            "Pianificare manutenzione preventiva e ciclo di sostituzione hardware",
            "Installare UPS con autonomia sufficiente per shutdown ordinato",
        ],
    },
    "SOFTWARE": {
        "threats": [
            "Sfruttamento di vulnerabilita' software note (CVE)",
            "Attacco ransomware o malware",
            "Attacco supply chain tramite dipendenze software",
            "Iniezione di codice malevolo (SQL injection, XSS)",
            "Abuso di privilegi applicativi",
            "Denial of Service (DoS/DDoS) su applicazioni esposte",
            "Compromissione credenziali di servizio/API",
        ],
        "vulnerabilities": [
            "Software non aggiornato / patch di sicurezza mancanti",
            "Configurazioni di default non modificate",
            "Assenza di vulnerability scanning periodico",
            "Mancanza di SAST/DAST nel ciclo di sviluppo",
            "Gestione inadeguata delle credenziali (hardcoded, non ruotate)",
            "Logging e monitoring insufficienti",
            "Assenza di WAF per applicazioni web esposte",
        ],
        "controls": ["A.8.8", "A.8.9", "A.8.16", "A.8.23", "A.8.25", "A.8.26", "A.8.27", "A.8.28", "A.8.31", "A.8.32"],
        "treatment_tips": [
            "Implementare processo di patch management con SLA definiti",
            "Configurare vulnerability scanning automatico (almeno mensile)",
            "Attivare WAF e rate limiting per applicazioni web esposte",
            "Adottare pratiche di sviluppo sicuro (OWASP, code review)",
        ],
    },
    "PEOPLE": {
        "threats": [
            "Errore umano nella gestione di dati o sistemi",
            "Social engineering / phishing mirato (spear phishing)",
            "Insider threat — dipendente insoddisfatto o malintenzionato",
            "Perdita di personale chiave (key person dependency)",
            "Violazione involontaria delle policy di sicurezza",
            "Condivisione non autorizzata di credenziali",
        ],
        "vulnerabilities": [
            "Formazione sulla sicurezza assente o insufficiente",
            "Mancanza di awareness sulle minacce di social engineering",
            "Assenza di verifiche background per ruoli sensibili",
            "Procedure di offboarding incomplete (accessi non revocati)",
            "Nessuna segregazione dei compiti per operazioni critiche",
            "Dipendenza da singoli individui senza knowledge sharing",
        ],
        "controls": ["A.5.4", "A.5.10", "A.6.1", "A.6.2", "A.6.3", "A.6.4", "A.6.5", "A.6.6", "A.6.7"],
        "treatment_tips": [
            "Pianificare formazione obbligatoria sulla sicurezza (almeno annuale)",
            "Condurre simulazioni di phishing periodiche",
            "Implementare processo di offboarding con checklist di revoca accessi",
            "Documentare procedure per garantire continuita' operativa",
        ],
    },
    "SERVICE": {
        "threats": [
            "Interruzione del servizio per guasto infrastrutturale",
            "Indisponibilita' del servizio cloud del provider",
            "Violazione SLA da parte del fornitore",
            "Perdita di dati ospitati su servizi di terze parti",
            "Attacco DDoS su servizi esposti a Internet",
            "Compromissione del servizio tramite API non protette",
        ],
        "vulnerabilities": [
            "Assenza di SLA formalizzati con il fornitore di servizi",
            "Mancanza di piano di disaster recovery per servizi critici",
            "Nessun monitoring della disponibilita' del servizio",
            "Dipendenza da un singolo fornitore (vendor lock-in)",
            "Mancanza di test di failover/recovery",
            "Configurazione API senza autenticazione forte",
        ],
        "controls": ["A.5.19", "A.5.20", "A.5.21", "A.5.22", "A.5.23", "A.5.29", "A.5.30", "A.8.6", "A.8.14"],
        "treatment_tips": [
            "Formalizzare SLA con penali per indisponibilita'",
            "Definire piano di disaster recovery con RTO/RPO per ogni servizio critico",
            "Implementare monitoring attivo della disponibilita' (uptime check)",
            "Valutare strategie multi-vendor per servizi critici",
        ],
    },
    "VENDOR": {
        "threats": [
            "Violazione dei dati da parte del fornitore (supply chain breach)",
            "Accesso non autorizzato del fornitore ai sistemi aziendali",
            "Cessazione improvvisa del fornitore (fallimento, acquisizione)",
            "Non conformita' del fornitore ai requisiti normativi (GDPR)",
            "Subappalto non autorizzato a terze parti",
        ],
        "vulnerabilities": [
            "Assenza di valutazione di sicurezza del fornitore (due diligence)",
            "Clausole di sicurezza mancanti nei contratti",
            "Nessun monitoraggio periodico della conformita' del fornitore",
            "Mancanza di piano di exit/transizione fornitore",
            "Accessi del fornitore non tracciati o non limitati",
        ],
        "controls": ["A.5.19", "A.5.20", "A.5.21", "A.5.22", "A.5.23"],
        "treatment_tips": [
            "Inserire clausole di sicurezza e audit nei contratti",
            "Condurre assessment di sicurezza prima dell'onboarding fornitore",
            "Pianificare revisioni periodiche della conformita' fornitore",
            "Definire piano di exit con tempistiche e responsabilita'",
        ],
    },
    "LOCATION": {
        "threats": [
            "Accesso fisico non autorizzato alla sede",
            "Danni da calamita' naturali (terremoto, alluvione)",
            "Incendio o allagamento nei locali tecnici",
            "Interruzione prolungata dei servizi di facility (elettricita', rete)",
            "Furto di apparecchiature dalla sede",
        ],
        "vulnerabilities": [
            "Controllo accessi fisici inadeguato o assente",
            "Assenza di sistema antincendio nei locali server",
            "Mancanza di piano di evacuazione e continuita'",
            "Nessun monitoraggio ambientale (temperatura, umidita')",
            "Cavi e infrastrutture di rete esposti o non protetti",
        ],
        "controls": ["A.7.1", "A.7.2", "A.7.3", "A.7.4", "A.7.5", "A.7.6", "A.7.7", "A.7.8", "A.7.9", "A.7.10", "A.7.11"],
        "treatment_tips": [
            "Installare controllo accessi con badge e videosorveglianza",
            "Verificare adeguatezza impianto antincendio e rilevazione fumo",
            "Implementare monitoraggio ambientale nella sala server",
            "Predisporre piano di continuita' per interruzione sede",
        ],
    },
}

# ── Generic threats (apply to any asset type) ────────────────────────

GENERIC_THREATS = [
    "Attacco mirato (APT) contro l'organizzazione",
    "Violazione delle normative (GDPR, NIS2) con sanzioni",
    "Interruzione operativa per evento imprevisto",
]

GENERIC_VULNERABILITIES = [
    "Mancanza di un programma di sensibilizzazione alla sicurezza",
    "Assenza di piano di risposta agli incidenti testato",
    "Documentazione di sicurezza incompleta o obsoleta",
]


# ── Suggestion engine ────────────────────────────────────────────────

def get_risk_suggestions(
    asset_type: Optional[str] = None,
    risk_category: Optional[str] = None,
    title: Optional[str] = None,
    description: Optional[str] = None,
    num_threats: int = 4,
    num_vulns: int = 4,
) -> dict:
    """Generate rule-based risk suggestions.

    Returns dict with: threats, vulnerabilities, suggested_controls,
    treatment_tips, treatment_option.
    """
    threats: list[str] = []
    vulnerabilities: list[str] = []
    controls: list[str] = []
    treatment_tips: list[str] = []

    # Primary source: asset type knowledge base
    if asset_type and asset_type.upper() in ASSET_THREAT_DB:
        db_entry = ASSET_THREAT_DB[asset_type.upper()]
        threats.extend(db_entry["threats"])
        vulnerabilities.extend(db_entry["vulnerabilities"])
        controls.extend(db_entry["controls"])
        treatment_tips.extend(db_entry["treatment_tips"])

    # Add generic entries
    threats.extend(GENERIC_THREATS)
    vulnerabilities.extend(GENERIC_VULNERABILITIES)

    # If no asset type matched, provide a broad selection
    if not threats:
        for entry in ASSET_THREAT_DB.values():
            threats.extend(entry["threats"][:2])
            vulnerabilities.extend(entry["vulnerabilities"][:2])
            controls.extend(entry["controls"][:2])
            treatment_tips.extend(entry["treatment_tips"][:1])

    # Deduplicate while preserving order
    seen_t: set[str] = set()
    unique_threats = []
    for t in threats:
        if t not in seen_t:
            seen_t.add(t)
            unique_threats.append(t)

    seen_v: set[str] = set()
    unique_vulns = []
    for v in vulnerabilities:
        if v not in seen_v:
            seen_v.add(v)
            unique_vulns.append(v)

    seen_c: set[str] = set()
    unique_controls = []
    for c in controls:
        if c not in seen_c:
            seen_c.add(c)
            unique_controls.append(c)

    # Select a subset (randomized for variety, but deterministic per asset type)
    selected_threats = unique_threats[:num_threats]
    selected_vulns = unique_vulns[:num_vulns]

    # Suggest treatment option based on context
    suggested_treatment = "MITIGATE"  # Default recommendation

    return {
        "threats": selected_threats,
        "vulnerabilities": selected_vulns,
        "suggested_controls": unique_controls,
        "treatment_tips": treatment_tips[:4],
        "suggested_treatment_option": suggested_treatment,
    }


# ── AI-enhanced suggestions (optional) ──────────────────────────────

def is_ai_available() -> bool:
    return bool(get_setting("openai_api_key"))


async def enhance_suggestions_with_ai(
    base_suggestions: dict,
    asset_type: Optional[str] = None,
    risk_category: Optional[str] = None,
    title: Optional[str] = None,
    description: Optional[str] = None,
) -> dict:
    """Enhance suggestions using OpenAI. Falls back to base on failure."""
    if not is_ai_available():
        return base_suggestions

    try:
        from openai import AsyncOpenAI

        client = AsyncOpenAI(api_key=get_setting("openai_api_key"))

        context_parts = []
        if asset_type:
            context_parts.append(f"Tipo asset: {asset_type}")
        if risk_category:
            context_parts.append(f"Categoria rischio: {risk_category}")
        if title:
            context_parts.append(f"Titolo rischio: {title}")
        if description:
            context_parts.append(f"Descrizione: {description}")

        context_text = "\n".join(context_parts) if context_parts else "Contesto generico"

        system_prompt = (
            "Sei un consulente esperto ISO 27001 per PMI italiane. "
            "Genera suggerimenti pratici e specifici per l'analisi dei rischi.\n"
            "Rispondi SOLO in formato JSON valido con questa struttura:\n"
            '{"threats": ["..."], "vulnerabilities": ["..."], '
            '"suggested_controls": ["A.x.y", ...], '
            '"treatment_tips": ["..."], '
            '"suggested_treatment_option": "MITIGATE|ACCEPT|TRANSFER_SHARE|AVOID"}\n'
            "Genera 4-5 elementi per threats e vulnerabilities.\n"
            "I controlli devono essere ID Annex A validi (es. A.5.1, A.8.8).\n"
            "Tutto in italiano."
        )

        user_prompt = (
            f"Suggerisci minacce, vulnerabilita' e trattamento per questo rischio:\n\n"
            f"{context_text}\n\n"
            f"Suggerimenti base di partenza:\n"
            f"Minacce: {', '.join(base_suggestions['threats'][:2])}\n"
            f"Vulnerabilita': {', '.join(base_suggestions['vulnerabilities'][:2])}"
        )

        response = await client.chat.completions.create(
            model=get_setting("openai_model", "gpt-4o-mini"),
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            temperature=0.5,
            max_tokens=1024,
            response_format={"type": "json_object"},
        )

        import json
        result_text = response.choices[0].message.content
        if result_text:
            ai_result = json.loads(result_text)
            # Validate structure
            if "threats" in ai_result and "vulnerabilities" in ai_result:
                return {
                    "threats": ai_result.get("threats", base_suggestions["threats"]),
                    "vulnerabilities": ai_result.get("vulnerabilities", base_suggestions["vulnerabilities"]),
                    "suggested_controls": ai_result.get("suggested_controls", base_suggestions["suggested_controls"]),
                    "treatment_tips": ai_result.get("treatment_tips", base_suggestions["treatment_tips"]),
                    "suggested_treatment_option": ai_result.get(
                        "suggested_treatment_option",
                        base_suggestions["suggested_treatment_option"],
                    ),
                }

        return base_suggestions

    except Exception as e:
        logger.error(f"AI risk suggestion enhancement failed: {e}")
        return base_suggestions


# ── Public API ───────────────────────────────────────────────────────

async def suggest_risks(
    asset_type: Optional[str] = None,
    risk_category: Optional[str] = None,
    title: Optional[str] = None,
    description: Optional[str] = None,
    use_ai: bool = False,
) -> dict:
    """Generate risk suggestions (hybrid: knowledge base + optional AI).

    Returns dict with: threats, vulnerabilities, suggested_controls,
    treatment_tips, suggested_treatment_option, ai_enhanced, ai_available.
    """
    # Step 1: Always generate knowledge-base suggestions
    base = get_risk_suggestions(
        asset_type=asset_type,
        risk_category=risk_category,
        title=title,
        description=description,
    )

    # Step 2: Optionally enhance with AI
    ai_enhanced = False
    if use_ai and is_ai_available():
        result = await enhance_suggestions_with_ai(
            base,
            asset_type=asset_type,
            risk_category=risk_category,
            title=title,
            description=description,
        )
        ai_enhanced = result != base
        suggestions = result
    else:
        suggestions = base

    return {
        **suggestions,
        "ai_enhanced": ai_enhanced,
        "ai_available": is_ai_available(),
    }
