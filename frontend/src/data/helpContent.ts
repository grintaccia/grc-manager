// Centralized help content for contextual help system
// Organized by page and by tooltip key

export interface PageHelpContent {
    title: string;
    description: string;
    tips: string[];
    isoRef?: string; // ISO 27001 clause reference
}

export interface TooltipHelpContent {
    text: string;
}

// ─── Page-level help (collapsible panel at top of each page) ────────────────

export const pageHelp: Record<string, PageHelpContent> = {
    dashboard: {
        title: "La tua panoramica ISMS",
        description:
            "La dashboard mostra lo stato complessivo del tuo Sistema di Gestione della Sicurezza delle Informazioni (ISMS). Usa questi indicatori per capire a colpo d'occhio dove intervenire.",
        tips: [
            "Il punteggio 'Audit Readiness' stima quanto sei pronto per un audit di certificazione — punta ad almeno l'80%",
            "Controlla regolarmente i rischi critici e le non-conformita' aperte",
            "L'activity feed ti mostra le ultime azioni del team — usalo per monitorare i progressi",
        ],
        isoRef: "Clausola 9.1 — Monitoraggio, misurazione, analisi e valutazione",
    },

    controls: {
        title: "Controlli Annex A — ISO 27001:2022",
        description:
            "I 93 controlli dell'Annex A sono le misure di sicurezza che puoi applicare. Non tutti sono obbligatori: la SoA (Statement of Applicability) definisce quali si applicano alla tua organizzazione.",
        tips: [
            "Inizia dai controlli organizzativi (A.5) — sono i fondamentali e spesso i piu' semplici da implementare",
            "Ogni controllo ha una guida pratica nella pagina di dettaglio — usala per capire cosa fare concretamente",
            "Lo stato del workflow (NOT_STARTED → VERIFIED) traccia il progresso di implementazione",
            "Carica le evidenze per ogni controllo — l'auditor le chiedera' durante la certificazione",
        ],
        isoRef: "Annex A — Riferimento ai controlli di sicurezza delle informazioni",
    },

    'control-detail': {
        title: "Dettaglio Controllo",
        description:
            "Questa pagina mostra tutto cio' che riguarda un singolo controllo: obiettivo, stato di implementazione, evidenze caricate, rischi collegati e documenti associati.",
        tips: [
            "Usa il workflow tracker per aggiornare lo stato di implementazione cliccando sugli step",
            "La sezione 'Implementation Guide' ti spiega passo-passo come implementare il controllo",
            "Carica le evidenze direttamente qui — supporta upload multiplo fino a 20 file",
            "Collega rischi e documenti dalle rispettive pagine per avere una vista completa",
        ],
        isoRef: "Clausola 6.1.3 — Trattamento del rischio (selezione controlli)",
    },

    risks: {
        title: "Registro dei Rischi",
        description:
            "Il risk assessment e' il cuore dell'ISO 27001. Identifica le minacce ai tuoi asset informativi, valuta probabilita' e impatto, e definisci come trattarli.",
        tips: [
            "Ogni rischio deve essere collegato ad almeno un asset — identifica prima i tuoi asset critici",
            "Usa la matrice 1-5 per probabilita' e impatto: il punteggio automatico determina la priorita'",
            "Le 4 opzioni di trattamento sono: Mitigare (ridurre), Accettare, Trasferire (assicurazione), Evitare",
            "Rivedi i rischi periodicamente — la review date ti ricorda quando farlo",
            "Collega i controlli dell'Annex A come misure di mitigazione",
        ],
        isoRef: "Clausola 6.1.2 — Valutazione del rischio",
    },

    soa: {
        title: "Statement of Applicability (SoA)",
        description:
            "La SoA e' un documento obbligatorio che elenca tutti i 93 controlli dell'Annex A, indicando quali sono applicabili e perche', e quali sono esclusi con giustificazione.",
        tips: [
            "Ogni controllo DEVE avere una decisione: applicabile o non applicabile",
            "Se escludi un controllo, DEVI fornire una giustificazione — l'auditor la verifichera'",
            "La SoA e' un documento vivo: aggiornala quando cambia il perimetro o i rischi",
            "Esporta la SoA in PDF per la documentazione formale dell'audit",
        ],
        isoRef: "Clausola 6.1.3 d) — Produrre una Dichiarazione di Applicabilita'",
    },

    audits: {
        title: "Gestione Audit",
        description:
            "Gli audit interni sono obbligatori per l'ISO 27001. Devi verificare regolarmente che il tuo ISMS funzioni come previsto. Gli audit esterni sono quelli di certificazione.",
        tips: [
            "Pianifica almeno un audit interno completo prima dell'audit di certificazione",
            "Ogni finding deve essere classificata: Osservazione, NC Minore, NC Maggiore, o Opportunita' di miglioramento",
            "Le NC (Non-Conformita') richiedono un'azione correttiva con causa radice e scadenza",
            "Documenta tutto: scope, obiettivi, conclusioni — l'auditor esterno li verifichera'",
        ],
        isoRef: "Clausola 9.2 — Audit interno",
    },

    'non-conformities': {
        title: "Non-Conformita' e Azioni Correttive",
        description:
            "Le non-conformita' sono deviazioni dai requisiti ISO 27001 o dalle tue policy. Ogni NC richiede analisi della causa radice, azione correttiva e verifica di efficacia.",
        tips: [
            "Il workflow NC ha 6 step: Aperta → Investigazione → Azione Pianificata → Implementata → Verificata → Chiusa",
            "La causa radice e' fondamentale — non limitarti a correggere il sintomo",
            "Definisci anche azioni preventive per evitare che il problema si ripresenti",
            "Le NC dalle audit hanno priorita' — risolvile prima della certificazione",
        ],
        isoRef: "Clausola 10.1 — Non-conformita' e azioni correttive",
    },

    incidents: {
        title: "Gestione Incidenti di Sicurezza",
        description:
            "La gestione degli incidenti e' un requisito chiave dell'ISO 27001. Registra, traccia e risolvi gli incidenti di sicurezza seguendo un workflow strutturato: Segnalazione → Indagine → Contenimento → Risoluzione → Chiusura.",
        tips: [
            "Segnala subito ogni incidente — la tempestivita' e' cruciale per limitare l'impatto",
            "Classifica correttamente severita' e categoria per prioritizzare la risposta",
            "Documenta la causa radice e le azioni correttive per il miglioramento continuo",
            "Registra le lessons learned — sono input prezioso per il riesame di direzione",
            "Gli incidenti gravi (data breach) possono richiedere notifica al Garante Privacy entro 72 ore",
        ],
        isoRef: "A.5.24-A.5.28 — Gestione degli incidenti di sicurezza delle informazioni",
    },

    training: {
        title: "Gestione Formazione — Consapevolezza e Competenza",
        description:
            "L'ISO 27001 richiede che tutto il personale riceva formazione adeguata sulla sicurezza delle informazioni. Gestisci le campagne formative, monitora il completamento e assicurati che nessuno resti indietro.",
        tips: [
            "Crea campagne formative e assegnale automaticamente a tutto il personale attivo",
            "Monitora il completamento campagna per campagna — l'auditor verifica che la formazione sia documentata",
            "Segna come completata la formazione man mano che le persone la completano",
            "Controlla i record scaduti e sollecita il completamento prima dell'audit",
            "La formazione sulla sicurezza e' un requisito continuo — pianifica campagne periodiche",
        ],
        isoRef: "A.6.3 — Consapevolezza, istruzione, formazione e addestramento sulla sicurezza delle informazioni",
    },

    documents: {
        title: "Gestione Documentale ISMS",
        description:
            "L'ISO 27001 richiede documentazione specifica: policy, procedure, registrazioni. Il workflow di approvazione garantisce che i documenti siano revisionati e controllati.",
        tips: [
            "I documenti obbligatori includono: Policy di sicurezza, SoA, Piano di trattamento rischi, Procedure audit",
            "Usa il workflow di approvazione: Bozza → Revisione → Approvato → Pubblicato",
            "Assegna un revisore per ogni documento — la revisione formale e' richiesta dall'audit",
            "Mantieni il versioning — l'auditor verifica che i documenti siano aggiornati",
        ],
        isoRef: "Clausola 7.5 — Informazioni documentate",
    },

    'gap-analysis': {
        title: "Gap Analysis",
        description:
            "La gap analysis confronta il tuo stato attuale con i requisiti ISO 27001. Ti aiuta a capire dove sei e quanto lavoro serve per raggiungere la conformita'. Con la funzione 'AI Gap Insights' puoi ottenere un'analisi intelligente con raccomandazioni prioritizzate.",
        tips: [
            "Fai una gap analysis all'inizio del progetto per pianificare le attivita'",
            "Il punteggio automatico si basa sui dati reali del sistema (controlli, rischi, evidenze, documenti)",
            "Il target di default e' 75% — un livello realistico per una PMI alla prima certificazione",
            "Ripeti la gap analysis periodicamente per misurare i progressi",
            "Usa 'Genera Insights' per ottenere raccomandazioni AI: quick win, aree di rischio e un punteggio di readiness complessivo",
        ],
        isoRef: "Clausola 4.1-4.4 — Contesto e ambito dell'organizzazione",
    },

    timeline: {
        title: "Timeline di Certificazione",
        description:
            "La timeline mostra le 14 tappe fondamentali verso la certificazione ISO 27001. Alcune avanzano automaticamente in base ai dati del sistema.",
        tips: [
            "Le milestone con calcolo automatico si aggiornano da sole quando completi attivita' nel sistema",
            "Imposta date target realistiche — una PMI tipica impiega 6-12 mesi per la certificazione",
            "Puoi saltare milestone non applicabili con lo stato 'SKIPPED'",
            "Usa le note per annotare decisioni o dipendenze importanti",
        ],
        isoRef: "Clausola 5.1 — Leadership e impegno",
    },

    'management-reviews': {
        title: "Riesame della Direzione",
        description:
            "Il riesame della direzione e' obbligatorio e deve essere condotto ad intervalli pianificati. Verifica che l'ISMS sia adeguato, appropriato ed efficace.",
        tips: [
            "Conduci almeno un riesame prima dell'audit di certificazione",
            "Lo snapshot automatico cattura i dati del sistema al momento della creazione — usalo come base",
            "Documenta decisioni concrete e azioni da intraprendere",
            "Includi: modifiche ISMS, feedback parti interessate, risultati audit, stato NC, risorse necessarie",
        ],
        isoRef: "Clausola 9.3 — Riesame della direzione",
    },

    evidence: {
        title: "Dashboard Evidenze",
        description:
            "Le evidenze dimostrano all'auditor che i controlli sono effettivamente implementati. Ogni controllo dovrebbe avere almeno un'evidenza associata.",
        tips: [
            "Tipi di evidenze comuni: screenshot, policy firmate, log di sistema, registri di formazione",
            "Imposta una data di validita' per le evidenze che scadono (es. certificati, audit log)",
            "Punta ad avere almeno un'evidenza per ogni controllo applicabile",
            "Usa l'upload multiplo per caricare piu' file contemporaneamente",
        ],
        isoRef: "Clausola 7.5.1 — Informazioni documentate (generali)",
    },

    people: {
        title: "Registro Persone",
        description:
            "Traccia il personale coinvolto nell'ISMS: ruoli, competenze, stato MFA, accessi privilegiati. Fondamentale per i controlli People (A.6).",
        tips: [
            "Identifica gli utenti con accesso privilegiato — richiedono controlli aggiuntivi",
            "Traccia lo stato MFA — e' una best practice di sicurezza essenziale",
            "Collega le persone ai ruoli ISMS: CISO, risk owner, asset owner, auditor interno",
        ],
        isoRef: "Clausola 7.2 — Competenza",
    },

    assets: {
        title: "Inventario Asset",
        description:
            "L'inventario degli asset informativi e' fondamentale per il risk assessment. Classifica ogni asset per tipo e valuta confidenzialita', integrita' e disponibilita' (CIA).",
        tips: [
            "Includi tutti i tipi: dati, hardware, software, persone, servizi, fornitori, sedi",
            "La classificazione CIA (1-5) determina la criticita' dell'asset",
            "Ogni asset dovrebbe avere un proprietario (owner) responsabile",
            "Usa l'import CSV per caricare rapidamente l'inventario esistente",
        ],
        isoRef: "A.5.9 — Inventario delle informazioni e degli altri asset associati",
    },

    vendors: {
        title: "Gestione Fornitori",
        description:
            "I fornitori che trattano informazioni della tua organizzazione devono essere valutati e monitorati. La criticita' determina il livello di due diligence richiesto.",
        tips: [
            "Classifica i fornitori per criticita': un fornitore cloud e' tipicamente 'Critical' o 'High'",
            "Traccia le date dei contratti — rinegozia includendo clausole di sicurezza",
            "Richiedi evidenze di conformita' ai fornitori critici (es. certificazione ISO 27001, SOC 2)",
        ],
        isoRef: "A.5.19-A.5.23 — Sicurezza delle informazioni nelle relazioni con i fornitori",
    },

    import: {
        title: "Importazione CSV",
        description:
            "Importa dati in blocco da file CSV per popolare rapidamente il sistema. Supporta asset, persone, fornitori e rischi.",
        tips: [
            "Scarica il template CSV per ogni tipo di entita' per avere il formato corretto",
            "I campi obbligatori sono indicati nella tabella di riferimento colonne",
            "L'anteprima ti mostra i dati prima dell'importazione — verificali attentamente",
            "In caso di errori, il sistema indica la riga e il campo problematico",
        ],
    },

    'policy-drafter': {
        title: "AI Policy Drafter",
        description:
            "Genera bozze di policy e procedure ISO 27001 personalizzate per la tua organizzazione. Scegli un template, inserisci le informazioni di contesto e ottieni un documento pronto da revisionare.",
        tips: [
            "Inizia con la 'Policy di Sicurezza delle Informazioni' — e' il documento fondamentale richiesto dalla clausola 5.2",
            "Compila tutti i campi di contesto (nome organizzazione, scope, settore) per una bozza piu' accurata",
            "Se hai configurato una chiave API OpenAI, attiva l'opzione AI per arricchire il contenuto con suggerimenti intelligenti",
            "Usa il pulsante 'Salva come Documento' per aggiungere la bozza direttamente al registro documentale",
            "Le bozze generate sono un punto di partenza — personalizzale sempre per la tua realta' aziendale",
        ],
        isoRef: "Clausola 5.2 — Politica per la sicurezza delle informazioni",
    },

    'business-continuity': {
        title: "Business Continuity — BCP/DRP",
        description:
            "La pianificazione della continuita' operativa (BCP) e del ripristino in caso di disastro (DRP) assicura che l'organizzazione possa continuare le attivita' critiche anche in caso di eventi gravi. Definisci scenari di rischio, tempi di ripristino (RTO/RPO) e strategie di recovery.",
        tips: [
            "Identifica gli scenari piu' probabili per la tua organizzazione: guasto IT, cyber attacco, eventi naturali",
            "RTO (Recovery Time Objective): quanto tempo puoi permetterti di restare fermo. RPO (Recovery Point Objective): quanti dati puoi permetterti di perdere",
            "Testa regolarmente i piani — un piano non testato non e' affidabile",
            "Inizia con gli scenari a priorita' critica e alta — sono quelli che l'auditor verifica per primi",
            "Documenta risorse necessarie e responsabili per ogni scenario — la chiarezza dei ruoli e' essenziale in emergenza",
        ],
        isoRef: "A.5.29-A.5.30 — Sicurezza delle informazioni durante le interruzioni / Prontezza ICT per la continuita' operativa",
    },

    guide: {
        title: "Knowledge Base ISO 27001",
        description:
            "Una raccolta di guide pratiche pensate per le PMI italiane che affrontano la certificazione ISO 27001 per la prima volta. Ogni articolo fornisce consigli concreti, checklist operative e riferimenti allo standard.",
        tips: [
            "Inizia dagli articoli nella categoria 'Per Iniziare' se sei alle prime armi con l'ISO 27001",
            "Usa la barra di ricerca per trovare rapidamente argomenti specifici",
            "Gli articoli correlati in fondo a ogni guida ti aiutano ad approfondire",
            "I contenuti sono mirati alle PMI — niente teoria accademica, solo consigli pratici",
        ],
        isoRef: "Clausola 7.3 — Consapevolezza",
    },
};

// ─── Tooltip-level help (inline ? icons) ────────────────────────────────────

export const tooltips: Record<string, TooltipHelpContent> = {
    // Dashboard
    "dashboard.audit-readiness":
        { text: "Punteggio stimato di preparazione all'audit basato su: controlli implementati, evidenze caricate, documenti approvati, rischi trattati e SoA completata." },
    "dashboard.total-controls":
        { text: "Numero totale dei 93 controlli dell'Annex A ISO 27001:2022. Non tutti devono essere implementati — dipende dalla tua SoA." },
    "dashboard.risks":
        { text: "Rischi identificati nel registro. I rischi critici (score >= 20) e alti (>= 15) richiedono attenzione prioritaria." },
    "dashboard.compliance":
        { text: "Percentuale di controlli che hanno raggiunto lo stato 'IMPLEMENTED' o superiore nel workflow di implementazione." },

    // Controls
    "controls.status":
        { text: "Lo stato del controllo nel workflow di implementazione: NOT_STARTED → PLANNED → IN_PROGRESS → IMPLEMENTED → TESTED → VERIFIED." },
    "controls.domain":
        { text: "I 4 domini dell'Annex A: Organizational (A.5), People (A.6), Physical (A.7), Technological (A.8)." },
    "controls.evidence-count":
        { text: "Numero di evidenze caricate per questo controllo. L'auditor si aspetta almeno un'evidenza per ogni controllo applicabile." },

    // Risks
    "risks.likelihood":
        { text: "Probabilita' che la minaccia si concretizzi (1=Rara, 2=Improbabile, 3=Possibile, 4=Probabile, 5=Quasi certa)." },
    "risks.impact":
        { text: "Impatto sull'organizzazione se il rischio si concretizza (1=Trascurabile, 2=Minore, 3=Moderato, 4=Significativo, 5=Catastrofico)." },
    "risks.risk-level":
        { text: "Punteggio di rischio = Probabilita' x Impatto. Critico >= 20, Alto >= 15, Medio >= 6, Basso < 6." },
    "risks.treatment":
        { text: "Mitigare: applica controlli per ridurre il rischio. Accettare: il rischio e' tollerabile. Trasferire: sposta il rischio (es. assicurazione). Evitare: elimina l'attivita' rischiosa." },
    "risks.residual":
        { text: "Rischio residuo dopo l'applicazione dei controlli di mitigazione. Deve essere entro la soglia di accettazione definita dalla direzione." },
    "risks.review-date":
        { text: "Data della prossima revisione del rischio. I rischi devono essere rivisti periodicamente per verificare che la valutazione sia ancora valida." },
    "risks.ai-suggestions":
        { text: "Usa il pulsante 'Suggerisci' nel dialog di creazione/modifica rischio per ottenere suggerimenti automatici su minacce, vulnerabilita' e trattamento basati sul tipo di asset selezionato." },

    // SoA
    "soa.applicable":
        { text: "Un controllo e' 'Applicabile' se e' rilevante per la tua organizzazione. Se lo escludi, devi giustificare il motivo." },
    "soa.justification":
        { text: "Per i controlli non applicabili, la giustificazione dell'esclusione e' obbligatoria e sara' verificata dall'auditor." },
    "soa.implementation":
        { text: "Note su come il controllo e' implementato nella pratica. Utile per la documentazione e per l'auditor." },

    // Audits
    "audits.type":
        { text: "Audit interno: condotto dal tuo team per verificare la conformita'. Audit esterno: condotto dall'ente di certificazione." },
    "audits.finding-type":
        { text: "Osservazione: suggerimento di miglioramento. NC Minore: non-conformita' isolata. NC Maggiore: mancanza sistematica che compromette l'ISMS. Opportunita': possibile miglioramento." },
    "audits.status":
        { text: "PLANNED: in pianificazione. IN_PROGRESS: audit in corso. COMPLETED: concluso, in attesa di follow-up. CLOSED: tutti i finding risolti." },

    // Documents
    "documents.workflow":
        { text: "Ciclo di vita: Bozza → Revisione (assegna revisore) → Approvato → Pubblicato. Puo' essere riportato a Bozza o Archiviato in qualsiasi momento." },
    "documents.type":
        { text: "POLICY: direttiva di alto livello. PROCEDURE: istruzioni operative. RECORD: registrazione di attivita'. TEMPLATE: modello riutilizzabile. OTHER: altro." },

    // Incidents
    "incidents.severity":
        { text: "Basso: impatto limitato, gestibile. Medio: impatto moderato, richiede attenzione. Alto: impatto significativo, richiede azione urgente. Critico: impatto grave, escalation immediata." },
    "incidents.workflow":
        { text: "5 step: Segnalato → In Indagine → Contenuto → Risolto → Chiuso. Il backend applica transizioni valide e imposta automaticamente i timestamp." },
    "incidents.category":
        { text: "Classifica l'incidente: Data Breach, Malware, Accesso Non Autorizzato, Sicurezza Fisica, Interruzione Servizio, Social Engineering, Violazione Policy, Altro." },

    // Non-Conformities
    "nc.severity":
        { text: "NC Minore: deviazione isolata, non compromette l'ISMS. NC Maggiore: mancanza sistematica che puo' impedire la certificazione." },
    "nc.root-cause":
        { text: "L'analisi della causa radice identifica il PERCHE' della non-conformita', non solo il COSA. Usa tecniche come i '5 Perche'' o il diagramma di Ishikawa." },
    "nc.workflow":
        { text: "6 step: Aperta → Investigazione (analisi causa) → Azione Pianificata → Implementata → Verificata (efficacia confermata) → Chiusa." },

    // Gap Analysis
    "gap.self-assessment":
        { text: "Valutazione soggettiva del tuo livello di maturita' per ogni dominio (0-100%). Confrontala con il punteggio automatico per calibrare." },
    "gap.auto-score":
        { text: "Punteggio calcolato automaticamente dal sistema basato su controlli implementati, evidenze, documenti e rischi trattati." },
    "gap.target":
        { text: "Livello target che vuoi raggiungere. Per una prima certificazione, 75% e' un obiettivo realistico." },

    // Management Reviews
    "review.snapshot":
        { text: "Lo snapshot cattura automaticamente lo stato del sistema (statistiche, rischi, audit, NC) al momento della creazione del riesame." },
    "review.decisions":
        { text: "Decisioni prese dalla direzione durante il riesame. Devono essere concrete e tracciabili (es. 'Approvato budget per penetration test Q3')." },

    // Evidence
    "evidence.valid-until":
        { text: "Data di scadenza dell'evidenza. Dopo questa data, il sistema generera' una notifica per ricordarti di rinnovarla." },
    "evidence.bulk-upload":
        { text: "Puoi caricare fino a 20 file contemporaneamente. Il sistema accetta qualsiasi formato (PDF, immagini, documenti, archivi)." },

    // Training
    "training_campaigns":
        { text: "Numero di campagne formative attive. Ogni campagna raggruppa un corso o argomento (es. Security Awareness) assegnato al personale." },
    "training_completion":
        { text: "Percentuale di record di formazione completati sul totale. Punta al 100% prima dell'audit di certificazione." },

    // Business Continuity
    "bcp_scenarios":
        { text: "Numero totale di scenari BCP/DRP definiti. Ogni scenario descrive un evento avverso (guasto IT, cyber attacco, disastro naturale) con la relativa strategia di ripristino." },
    "bcp_tested":
        { text: "Percentuale di scenari BCP che sono stati testati almeno una volta. Un piano non testato non offre garanzie — l'auditor verifica che i test siano documentati." },
};
