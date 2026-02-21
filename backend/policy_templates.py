"""
Smart policy templates for ISO 27001 certification.
Each template contains structured sections with placeholder variables
that get filled in with organization context.

Targeted at Italian SMBs going through first-time certification.
"""

from __future__ import annotations
from dataclasses import dataclass, field


@dataclass
class TemplateSection:
    heading: str
    body: str  # May contain {placeholders}


@dataclass
class PolicyTemplate:
    id: str
    title: str
    description: str
    iso_ref: str  # e.g. "5.2", "A.5.1"
    doc_type: str  # Maps to Document.type (Policy, Procedure, etc.)
    sections: list[TemplateSection] = field(default_factory=list)
    related_controls: list[str] = field(default_factory=list)  # Annex A IDs
    placeholders: list[str] = field(default_factory=list)  # Required context keys


# ── Template definitions ─────────────────────────────────────────────

TEMPLATES: list[PolicyTemplate] = [
    # ── 1. Information Security Policy (mandatory) ───────────────────
    PolicyTemplate(
        id="info-security-policy",
        title="Policy di Sicurezza delle Informazioni",
        description="La policy fondamentale dell'ISMS — obbligatoria per la certificazione ISO 27001 (clausola 5.2).",
        iso_ref="5.2",
        doc_type="Policy",
        related_controls=["A.5.1"],
        placeholders=["org_name", "scope"],
        sections=[
            TemplateSection(
                heading="1. Scopo e campo di applicazione",
                body=(
                    "La presente policy definisce i principi e le linee guida per la gestione "
                    "della sicurezza delle informazioni di {org_name}.\n\n"
                    "Si applica a: {scope}.\n\n"
                    "Tutte le informazioni gestite dall'organizzazione, indipendentemente dal formato "
                    "(digitale, cartaceo, verbale), sono soggette a questa policy."
                ),
            ),
            TemplateSection(
                heading="2. Riferimenti normativi",
                body=(
                    "- ISO/IEC 27001:2022 — Sistemi di gestione della sicurezza delle informazioni\n"
                    "- ISO/IEC 27002:2022 — Controlli di sicurezza delle informazioni\n"
                    "- Regolamento UE 2016/679 (GDPR)\n"
                    "- Normativa nazionale applicabile in materia di protezione dei dati"
                ),
            ),
            TemplateSection(
                heading="3. Principi di sicurezza delle informazioni",
                body=(
                    "{org_name} si impegna a proteggere le proprie informazioni garantendo:\n\n"
                    "- **Riservatezza**: le informazioni sono accessibili solo a chi e' autorizzato\n"
                    "- **Integrita'**: le informazioni sono accurate e complete\n"
                    "- **Disponibilita'**: le informazioni sono accessibili quando necessario\n\n"
                    "Questi principi si applicano a tutti i processi, sistemi e attivita' inclusi "
                    "nel perimetro dell'ISMS."
                ),
            ),
            TemplateSection(
                heading="4. Obiettivi di sicurezza",
                body=(
                    "Gli obiettivi di sicurezza delle informazioni di {org_name} sono:\n\n"
                    "1. Proteggere le informazioni aziendali e dei clienti da accessi non autorizzati\n"
                    "2. Garantire la continuita' operativa dei servizi critici\n"
                    "3. Rispettare i requisiti legali, normativi e contrattuali applicabili\n"
                    "4. Promuovere una cultura della sicurezza tra tutto il personale\n"
                    "5. Migliorare continuamente l'efficacia del Sistema di Gestione della Sicurezza delle Informazioni"
                ),
            ),
            TemplateSection(
                heading="5. Ruoli e responsabilita'",
                body=(
                    "- **Direzione**: fornisce risorse e dimostra leadership e impegno verso l'ISMS\n"
                    "- **Responsabile ISMS**: coordina l'implementazione, il monitoraggio e il miglioramento dell'ISMS\n"
                    "- **Responsabili di funzione**: implementano i controlli nelle proprie aree di competenza\n"
                    "- **Tutto il personale**: rispetta le policy e segnala incidenti o vulnerabilita'\n"
                    "- **Fornitori**: rispettano i requisiti di sicurezza definiti contrattualmente"
                ),
            ),
            TemplateSection(
                heading="6. Gestione del rischio",
                body=(
                    "{org_name} adotta un approccio basato sul rischio per la sicurezza delle informazioni. "
                    "I rischi vengono identificati, valutati e trattati secondo la metodologia definita nella "
                    "procedura di risk assessment. Il registro dei rischi viene rivisto periodicamente e "
                    "aggiornato in caso di cambiamenti significativi."
                ),
            ),
            TemplateSection(
                heading="7. Conformita' e sanzioni",
                body=(
                    "La violazione di questa policy puo' comportare azioni disciplinari proporzionate "
                    "alla gravita' dell'infrazione, inclusa la risoluzione del rapporto di lavoro nei "
                    "casi piu' gravi.\n\n"
                    "La conformita' a questa policy viene verificata tramite audit interni periodici."
                ),
            ),
            TemplateSection(
                heading="8. Revisione",
                body=(
                    "Questa policy viene riesaminata almeno annualmente o in occasione di cambiamenti "
                    "significativi nell'organizzazione, nei rischi o nel contesto normativo."
                ),
            ),
        ],
    ),

    # ── 2. Acceptable Use Policy ─────────────────────────────────────
    PolicyTemplate(
        id="acceptable-use-policy",
        title="Policy di Utilizzo Accettabile",
        description="Regole per l'uso corretto delle risorse informatiche aziendali (controllo A.5.10).",
        iso_ref="A.5.10",
        doc_type="Policy",
        related_controls=["A.5.10", "A.8.1"],
        placeholders=["org_name"],
        sections=[
            TemplateSection(
                heading="1. Scopo",
                body=(
                    "Questa policy definisce le regole di utilizzo accettabile delle risorse "
                    "informatiche e delle informazioni di {org_name}. Si applica a tutto il personale, "
                    "collaboratori e terze parti che accedono ai sistemi aziendali."
                ),
            ),
            TemplateSection(
                heading="2. Risorse informatiche",
                body=(
                    "Le risorse informatiche includono: computer, dispositivi mobili, reti, "
                    "e-mail, internet, servizi cloud, software e dati aziendali. "
                    "Tutte le risorse sono di proprieta' di {org_name} e sono fornite esclusivamente "
                    "per finalita' lavorative."
                ),
            ),
            TemplateSection(
                heading="3. Regole generali di utilizzo",
                body=(
                    "- Utilizzare le risorse informatiche solo per scopi lavorativi autorizzati\n"
                    "- Non condividere le proprie credenziali di accesso con nessuno\n"
                    "- Bloccare la postazione di lavoro quando ci si allontana\n"
                    "- Non installare software non autorizzato sui dispositivi aziendali\n"
                    "- Non memorizzare dati aziendali su dispositivi personali senza autorizzazione\n"
                    "- Segnalare immediatamente qualsiasi incidente o sospetta violazione di sicurezza"
                ),
            ),
            TemplateSection(
                heading="4. Utilizzo di Internet e posta elettronica",
                body=(
                    "- L'accesso a Internet e' consentito per attivita' lavorative\n"
                    "- E' vietato accedere a siti con contenuti illegali, offensivi o pericolosi\n"
                    "- Le e-mail aziendali non devono essere usate per scopi personali significativi\n"
                    "- Non aprire allegati o link sospetti — segnalare al responsabile IT\n"
                    "- Non inviare informazioni riservate via e-mail senza cifratura"
                ),
            ),
            TemplateSection(
                heading="5. Dispositivi mobili e lavoro remoto",
                body=(
                    "- I dispositivi mobili aziendali devono avere PIN/password e cifratura attiva\n"
                    "- Il lavoro remoto richiede l'uso di VPN per accedere alle risorse aziendali\n"
                    "- Segnalare immediatamente lo smarrimento o il furto di dispositivi aziendali\n"
                    "- Non utilizzare reti Wi-Fi pubbliche senza VPN"
                ),
            ),
            TemplateSection(
                heading="6. Violazioni",
                body=(
                    "Le violazioni di questa policy saranno gestite secondo le procedure disciplinari "
                    "di {org_name}. Le violazioni gravi possono comportare sanzioni disciplinari fino "
                    "alla risoluzione del rapporto di lavoro."
                ),
            ),
        ],
    ),

    # ── 3. Access Control Policy ─────────────────────────────────────
    PolicyTemplate(
        id="access-control-policy",
        title="Policy di Controllo degli Accessi",
        description="Regole per la gestione degli accessi logici e fisici alle informazioni (controllo A.5.15).",
        iso_ref="A.5.15",
        doc_type="Policy",
        related_controls=["A.5.15", "A.5.16", "A.5.17", "A.5.18", "A.8.2", "A.8.3", "A.8.5"],
        placeholders=["org_name"],
        sections=[
            TemplateSection(
                heading="1. Scopo",
                body=(
                    "Questa policy definisce i principi e le regole per il controllo degli accessi "
                    "alle informazioni e ai sistemi informatici di {org_name}, in conformita' con i "
                    "requisiti ISO 27001 e il principio del minimo privilegio."
                ),
            ),
            TemplateSection(
                heading="2. Principi generali",
                body=(
                    "- **Need-to-know**: l'accesso alle informazioni e' concesso solo a chi ne ha "
                    "necessita' per svolgere le proprie mansioni\n"
                    "- **Minimo privilegio**: i permessi assegnati sono i minimi necessari\n"
                    "- **Segregation of duties**: le funzioni critiche sono separate per prevenire frodi\n"
                    "- **Default deny**: per default, l'accesso e' negato; deve essere esplicitamente concesso"
                ),
            ),
            TemplateSection(
                heading="3. Gestione delle identita'",
                body=(
                    "- Ogni utente ha un account personale univoco (niente account condivisi)\n"
                    "- Gli account vengono creati su richiesta formale del responsabile\n"
                    "- Gli account vengono disattivati entro 24 ore dalla cessazione del rapporto\n"
                    "- Gli account non utilizzati per 90 giorni vengono sospesi automaticamente\n"
                    "- Gli account privilegiati (admin) sono assegnati solo al personale autorizzato"
                ),
            ),
            TemplateSection(
                heading="4. Autenticazione",
                body=(
                    "- Le password devono rispettare i requisiti minimi: almeno 12 caratteri, complessita'\n"
                    "- L'autenticazione multi-fattore (MFA) e' obbligatoria per: accesso remoto, account "
                    "privilegiati, sistemi critici, accesso alla posta elettronica\n"
                    "- Le password non devono essere riutilizzate per almeno 12 mesi\n"
                    "- I tentativi di accesso falliti sono limitati (blocco dopo 5 tentativi)"
                ),
            ),
            TemplateSection(
                heading="5. Revisione degli accessi",
                body=(
                    "I diritti di accesso vengono rivisti:\n"
                    "- Trimestralmente per gli account privilegiati\n"
                    "- Semestralmente per tutti gli altri account\n"
                    "- Immediatamente in caso di cambio di ruolo o cessazione del rapporto"
                ),
            ),
            TemplateSection(
                heading="6. Accesso fisico",
                body=(
                    "L'accesso fisico alle aree contenenti sistemi critici (server room, archivi) "
                    "e' limitato al personale autorizzato e viene registrato tramite sistemi di controllo."
                ),
            ),
        ],
    ),

    # ── 4. Risk Management Procedure ─────────────────────────────────
    PolicyTemplate(
        id="risk-management-procedure",
        title="Procedura di Gestione del Rischio",
        description="Metodologia per l'identificazione, valutazione e trattamento dei rischi informativi (clausola 6.1.2).",
        iso_ref="6.1.2",
        doc_type="Procedure",
        related_controls=["A.5.9"],
        placeholders=["org_name"],
        sections=[
            TemplateSection(
                heading="1. Scopo",
                body=(
                    "Questa procedura definisce la metodologia adottata da {org_name} per "
                    "l'identificazione, la valutazione e il trattamento dei rischi relativi alla "
                    "sicurezza delle informazioni, in conformita' con la clausola 6.1.2 dell'ISO 27001."
                ),
            ),
            TemplateSection(
                heading="2. Identificazione dei rischi",
                body=(
                    "I rischi vengono identificati attraverso:\n"
                    "- Inventario degli asset informativi e dei processi critici\n"
                    "- Analisi delle minacce e delle vulnerabilita' per ogni asset\n"
                    "- Considerazione del contesto interno ed esterno dell'organizzazione\n"
                    "- Feedback da incidenti, audit e riesami della direzione"
                ),
            ),
            TemplateSection(
                heading="3. Valutazione dei rischi",
                body=(
                    "Ogni rischio viene valutato secondo due dimensioni:\n\n"
                    "**Probabilita'** (1-5): 1=Rara, 2=Improbabile, 3=Possibile, 4=Probabile, 5=Quasi certa\n\n"
                    "**Impatto** (1-5): 1=Trascurabile, 2=Minore, 3=Moderato, 4=Significativo, 5=Catastrofico\n\n"
                    "**Punteggio di rischio** = Probabilita' x Impatto (1-25)\n\n"
                    "Classificazione: Basso (1-5), Medio (6-14), Alto (15-19), Critico (20-25)"
                ),
            ),
            TemplateSection(
                heading="4. Trattamento dei rischi",
                body=(
                    "Per ogni rischio sopra la soglia di accettazione (score >= 15), si seleziona "
                    "una delle seguenti opzioni:\n\n"
                    "- **Mitigare**: applicare controlli per ridurre probabilita' e/o impatto\n"
                    "- **Trasferire**: trasferire il rischio a terzi (es. polizza cyber)\n"
                    "- **Evitare**: eliminare l'attivita' che genera il rischio\n"
                    "- **Accettare**: accettare il rischio residuo (solo con approvazione della direzione)\n\n"
                    "Per ogni rischio mitigato, i controlli selezionati sono tracciati nella SoA."
                ),
            ),
            TemplateSection(
                heading="5. Monitoraggio e revisione",
                body=(
                    "Il registro dei rischi viene rivisto:\n"
                    "- Almeno semestralmente per i rischi critici e alti\n"
                    "- Annualmente per tutti gli altri rischi\n"
                    "- Immediatamente dopo incidenti significativi o cambiamenti rilevanti\n\n"
                    "I risultati del risk assessment sono presentati alla direzione durante il riesame."
                ),
            ),
        ],
    ),

    # ── 5. Incident Management Procedure ─────────────────────────────
    PolicyTemplate(
        id="incident-management-procedure",
        title="Procedura di Gestione degli Incidenti",
        description="Come identificare, gestire e imparare dagli incidenti di sicurezza (controlli A.5.24-A.5.28).",
        iso_ref="A.5.24",
        doc_type="Procedure",
        related_controls=["A.5.24", "A.5.25", "A.5.26", "A.5.27", "A.5.28"],
        placeholders=["org_name"],
        sections=[
            TemplateSection(
                heading="1. Scopo",
                body=(
                    "Questa procedura definisce le modalita' di gestione degli incidenti di sicurezza "
                    "delle informazioni di {org_name}, dalla segnalazione alla chiusura, inclusa "
                    "l'analisi post-incidente."
                ),
            ),
            TemplateSection(
                heading="2. Definizioni",
                body=(
                    "- **Evento di sicurezza**: qualsiasi occorrenza che potrebbe indicare una "
                    "violazione della sicurezza (es. alert del sistema, e-mail sospetta)\n"
                    "- **Incidente di sicurezza**: un evento confermato che ha un impatto negativo "
                    "sulla riservatezza, integrita' o disponibilita' delle informazioni\n"
                    "- **Data breach**: un incidente che comporta la divulgazione non autorizzata "
                    "di dati personali (con obbligo di notifica al Garante entro 72 ore)"
                ),
            ),
            TemplateSection(
                heading="3. Segnalazione",
                body=(
                    "Tutto il personale e' tenuto a segnalare immediatamente qualsiasi evento "
                    "di sicurezza sospetto tramite:\n"
                    "- E-mail al responsabile IT/ISMS\n"
                    "- Telefono in caso di urgenza\n\n"
                    "La segnalazione deve includere: cosa e' successo, quando, quali sistemi/dati "
                    "sono coinvolti, e le azioni gia' intraprese."
                ),
            ),
            TemplateSection(
                heading="4. Classificazione e risposta",
                body=(
                    "Gli incidenti vengono classificati per gravita':\n\n"
                    "- **Bassa**: impatto limitato, nessuna perdita di dati (es. tentativo di phishing bloccato)\n"
                    "- **Media**: impatto moderato, possibile esposizione limitata (es. malware contenuto)\n"
                    "- **Alta**: impatto significativo, perdita di dati o interruzione servizi\n"
                    "- **Critica**: impatto grave, data breach confermato o interruzione prolungata\n\n"
                    "I tempi di risposta target sono: Critica < 1 ora, Alta < 4 ore, Media < 24 ore, Bassa < 72 ore."
                ),
            ),
            TemplateSection(
                heading="5. Analisi post-incidente",
                body=(
                    "Al termine di ogni incidente di gravita' media o superiore:\n"
                    "- Documentare causa radice, impatto effettivo e azioni intraprese\n"
                    "- Identificare lezioni apprese e azioni preventive\n"
                    "- Aggiornare il registro dei rischi se necessario\n"
                    "- Presentare i risultati nel prossimo riesame della direzione"
                ),
            ),
        ],
    ),

    # ── 6. Data Classification Policy ────────────────────────────────
    PolicyTemplate(
        id="data-classification-policy",
        title="Policy di Classificazione delle Informazioni",
        description="Schema di classificazione delle informazioni e regole di trattamento per ogni livello (controlli A.5.12-A.5.13).",
        iso_ref="A.5.12",
        doc_type="Policy",
        related_controls=["A.5.12", "A.5.13"],
        placeholders=["org_name"],
        sections=[
            TemplateSection(
                heading="1. Scopo",
                body=(
                    "Questa policy definisce lo schema di classificazione delle informazioni "
                    "di {org_name} e le regole di trattamento per ogni livello di classificazione."
                ),
            ),
            TemplateSection(
                heading="2. Livelli di classificazione",
                body=(
                    "Le informazioni di {org_name} sono classificate nei seguenti livelli:\n\n"
                    "- **PUBBLICA**: informazioni destinate alla diffusione pubblica (es. brochure, sito web)\n"
                    "- **INTERNA**: informazioni per uso interno, non destinate all'esterno "
                    "(es. procedure operative, organigramma)\n"
                    "- **RISERVATA**: informazioni sensibili la cui divulgazione potrebbe causare danno "
                    "(es. dati clienti, contratti, dati finanziari)\n"
                    "- **STRETTAMENTE RISERVATA**: informazioni la cui divulgazione causerebbe danno grave "
                    "(es. dati personali particolari, segreti commerciali, credenziali di sistema)"
                ),
            ),
            TemplateSection(
                heading="3. Regole di trattamento",
                body=(
                    "| Livello | Accesso | Trasmissione | Conservazione | Distruzione |\n"
                    "|---------|---------|-------------|---------------|-------------|\n"
                    "| Pubblica | Tutti | Nessuna restrizione | Nessuna restrizione | Normale |\n"
                    "| Interna | Dipendenti | E-mail aziendale | Sistemi aziendali | Normale |\n"
                    "| Riservata | Need-to-know | Cifratura raccomandata | Cifratura a riposo | Distruzione sicura |\n"
                    "| Strettamente Riservata | Autorizzazione esplicita | Cifratura obbligatoria | Cifratura obbligatoria | Distruzione certificata |"
                ),
            ),
            TemplateSection(
                heading="4. Etichettatura",
                body=(
                    "Le informazioni classificate come RISERVATE o STRETTAMENTE RISERVATE devono "
                    "essere etichettate chiaramente (header/footer nei documenti, tag nei sistemi).\n\n"
                    "Le informazioni non etichettate sono considerate INTERNE per default."
                ),
            ),
            TemplateSection(
                heading="5. Responsabilita'",
                body=(
                    "Il proprietario dell'informazione (information owner) e' responsabile di "
                    "assegnare e mantenere la classificazione. La classificazione deve essere "
                    "rivista annualmente o quando cambia il contesto."
                ),
            ),
        ],
    ),

    # ── 7. Supplier Security Policy ──────────────────────────────────
    PolicyTemplate(
        id="supplier-security-policy",
        title="Policy di Sicurezza dei Fornitori",
        description="Requisiti di sicurezza per la selezione e gestione dei fornitori (controlli A.5.19-A.5.23).",
        iso_ref="A.5.19",
        doc_type="Policy",
        related_controls=["A.5.19", "A.5.20", "A.5.21", "A.5.22", "A.5.23"],
        placeholders=["org_name"],
        sections=[
            TemplateSection(
                heading="1. Scopo",
                body=(
                    "Questa policy definisce i requisiti di sicurezza delle informazioni che "
                    "{org_name} applica nella selezione, contrattualizzazione e monitoraggio "
                    "dei fornitori che accedono alle informazioni o ai sistemi aziendali."
                ),
            ),
            TemplateSection(
                heading="2. Classificazione dei fornitori",
                body=(
                    "I fornitori vengono classificati per criticita':\n\n"
                    "- **Critico**: accede a dati strettamente riservati o gestisce sistemi core "
                    "(es. cloud provider, consulente IT, fornitore ERP)\n"
                    "- **Alto**: accede a dati riservati o gestisce servizi importanti\n"
                    "- **Medio**: accede a dati interni limitati\n"
                    "- **Basso**: nessun accesso a informazioni o sistemi aziendali"
                ),
            ),
            TemplateSection(
                heading="3. Requisiti di sicurezza contrattuali",
                body=(
                    "I contratti con fornitori di criticita' Alta o Critica devono includere:\n"
                    "- Clausole di riservatezza (NDA)\n"
                    "- Requisiti minimi di sicurezza (cifratura, accessi, backup)\n"
                    "- Diritto di audit\n"
                    "- Obblighi di notifica in caso di incidenti\n"
                    "- Clausole di restituzione/distruzione dati a fine contratto\n"
                    "- SLA di sicurezza misurabili"
                ),
            ),
            TemplateSection(
                heading="4. Monitoraggio",
                body=(
                    "I fornitori critici vengono monitorati:\n"
                    "- Annualmente: revisione della conformita' ai requisiti di sicurezza\n"
                    "- Alla scadenza contrattuale: valutazione completa per il rinnovo\n"
                    "- In caso di incidente: verifica immediata e azioni correttive\n\n"
                    "Le evidenze di conformita' richieste includono: certificazioni (ISO 27001, SOC 2), "
                    "report di audit, questionari di sicurezza compilati."
                ),
            ),
        ],
    ),

    # ── 8. Backup Policy ─────────────────────────────────────────────
    PolicyTemplate(
        id="backup-policy",
        title="Policy di Backup e Ripristino",
        description="Strategia di backup, test di ripristino e conservazione dei dati (controllo A.8.13).",
        iso_ref="A.8.13",
        doc_type="Policy",
        related_controls=["A.8.13", "A.8.14"],
        placeholders=["org_name"],
        sections=[
            TemplateSection(
                heading="1. Scopo",
                body=(
                    "Questa policy definisce la strategia di backup e ripristino dei dati "
                    "di {org_name}, garantendo la disponibilita' e l'integrita' delle informazioni "
                    "in caso di guasto, errore umano o incidente di sicurezza."
                ),
            ),
            TemplateSection(
                heading="2. Strategia di backup (3-2-1)",
                body=(
                    "{org_name} adotta la strategia 3-2-1:\n\n"
                    "- **3** copie dei dati (1 originale + 2 backup)\n"
                    "- **2** supporti diversi (es. disco locale + cloud)\n"
                    "- **1** copia offsite (geograficamente separata)\n\n"
                    "I backup sono cifrati sia in transito che a riposo."
                ),
            ),
            TemplateSection(
                heading="3. Frequenza e conservazione",
                body=(
                    "| Tipo di dato | Frequenza backup | Conservazione | RPO |\n"
                    "|-------------|-----------------|---------------|-----|\n"
                    "| Database critici | Giornaliero | 30 giorni | 24 ore |\n"
                    "| File server | Giornaliero | 30 giorni | 24 ore |\n"
                    "| E-mail | Giornaliero | 90 giorni | 24 ore |\n"
                    "| Configurazioni | Settimanale | 90 giorni | 7 giorni |\n"
                    "| Immagini server | Mensile | 12 mesi | 30 giorni |"
                ),
            ),
            TemplateSection(
                heading="4. Test di ripristino",
                body=(
                    "I backup vengono testati con le seguenti frequenze:\n"
                    "- Mensile: verifica automatica dell'integrita' dei backup\n"
                    "- Trimestrale: test di ripristino di file/cartelle singole\n"
                    "- Semestrale: test di ripristino completo di un sistema critico\n\n"
                    "I risultati dei test vengono documentati come evidenza per l'audit."
                ),
            ),
            TemplateSection(
                heading="5. Responsabilita'",
                body=(
                    "Il responsabile IT e' responsabile dell'esecuzione dei backup e dei test "
                    "di ripristino. I risultati anomali vengono segnalati al responsabile ISMS "
                    "e gestiti come incidenti."
                ),
            ),
        ],
    ),

    # ── 9. Change Management Procedure ───────────────────────────────
    PolicyTemplate(
        id="change-management-procedure",
        title="Procedura di Change Management",
        description="Gestione controllata delle modifiche ai sistemi IT e ai processi (controllo A.8.32).",
        iso_ref="A.8.32",
        doc_type="Procedure",
        related_controls=["A.8.32", "A.8.9"],
        placeholders=["org_name"],
        sections=[
            TemplateSection(
                heading="1. Scopo",
                body=(
                    "Questa procedura definisce il processo di gestione delle modifiche (change "
                    "management) ai sistemi informatici e ai processi di {org_name}, al fine di "
                    "minimizzare i rischi derivanti da cambiamenti non controllati."
                ),
            ),
            TemplateSection(
                heading="2. Ambito",
                body=(
                    "Si applica a tutte le modifiche a:\n"
                    "- Sistemi e applicazioni in produzione\n"
                    "- Infrastruttura di rete\n"
                    "- Configurazioni di sicurezza\n"
                    "- Procedure e processi dell'ISMS"
                ),
            ),
            TemplateSection(
                heading="3. Processo di change management",
                body=(
                    "1. **Richiesta**: il richiedente descrive la modifica e la motivazione\n"
                    "2. **Valutazione**: analisi dell'impatto sulla sicurezza e sulla operativita'\n"
                    "3. **Approvazione**: autorizzazione del responsabile IT e, per le modifiche "
                    "critiche, del responsabile ISMS\n"
                    "4. **Implementazione**: esecuzione della modifica secondo il piano approvato\n"
                    "5. **Verifica**: test per confermare che la modifica funziona come previsto\n"
                    "6. **Chiusura**: documentazione del risultato e aggiornamento della configurazione"
                ),
            ),
            TemplateSection(
                heading="4. Change di emergenza",
                body=(
                    "In caso di emergenza (es. patch critica di sicurezza), la modifica puo' "
                    "essere implementata con approvazione verbale del responsabile IT, ma deve "
                    "essere documentata retroattivamente entro 24 ore."
                ),
            ),
            TemplateSection(
                heading="5. Rollback",
                body=(
                    "Per ogni change deve essere definito un piano di rollback che permetta di "
                    "ripristinare lo stato precedente in caso di problemi. Il piano di rollback "
                    "deve essere testato prima dell'implementazione per le modifiche critiche."
                ),
            ),
        ],
    ),

    # ── 10. Business Continuity Policy ───────────────────────────────
    PolicyTemplate(
        id="business-continuity-policy",
        title="Policy di Continuita' Operativa",
        description="Principi per garantire la continuita' dei servizi critici (controlli A.5.29-A.5.30).",
        iso_ref="A.5.29",
        doc_type="Policy",
        related_controls=["A.5.29", "A.5.30"],
        placeholders=["org_name"],
        sections=[
            TemplateSection(
                heading="1. Scopo",
                body=(
                    "Questa policy definisce i principi di {org_name} per garantire la continuita' "
                    "dei servizi critici in caso di interruzione significativa, in conformita' "
                    "con i controlli A.5.29 e A.5.30 dell'ISO 27001."
                ),
            ),
            TemplateSection(
                heading="2. Servizi critici",
                body=(
                    "I servizi critici di {org_name} e i relativi obiettivi di ripristino sono "
                    "definiti tramite una Business Impact Analysis (BIA).\n\n"
                    "Per ogni servizio critico sono definiti:\n"
                    "- **RTO** (Recovery Time Objective): tempo massimo di interruzione tollerabile\n"
                    "- **RPO** (Recovery Point Objective): perdita massima di dati tollerabile"
                ),
            ),
            TemplateSection(
                heading="3. Piani di continuita'",
                body=(
                    "Per ogni servizio critico, {org_name} mantiene un piano di continuita' che include:\n"
                    "- Procedure di attivazione del piano\n"
                    "- Ruoli e responsabilita' durante l'emergenza\n"
                    "- Procedure di ripristino passo-passo\n"
                    "- Contatti di emergenza (interni ed esterni)\n"
                    "- Criteri per il ritorno alla normalita'"
                ),
            ),
            TemplateSection(
                heading="4. Test e manutenzione",
                body=(
                    "I piani di continuita' vengono testati almeno annualmente attraverso:\n"
                    "- Esercitazioni tabletop (simulazione su carta)\n"
                    "- Test tecnici di ripristino (failover)\n\n"
                    "I risultati dei test vengono documentati e i piani aggiornati in base "
                    "alle lezioni apprese."
                ),
            ),
        ],
    ),
]

# ── Lookup helpers ───────────────────────────────────────────────────

TEMPLATES_BY_ID: dict[str, PolicyTemplate] = {t.id: t for t in TEMPLATES}


def get_template(template_id: str) -> PolicyTemplate | None:
    return TEMPLATES_BY_ID.get(template_id)


def list_templates() -> list[dict]:
    """Return a lightweight summary of each template for the frontend."""
    return [
        {
            "id": t.id,
            "title": t.title,
            "description": t.description,
            "iso_ref": t.iso_ref,
            "doc_type": t.doc_type,
            "related_controls": t.related_controls,
            "placeholders": t.placeholders,
        }
        for t in TEMPLATES
    ]
