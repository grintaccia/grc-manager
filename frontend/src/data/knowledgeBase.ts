// Knowledge Base articles for ISO 27001 certification guidance
// Targeted at Italian SMBs going through first-time certification

export type ArticleCategory =
    | "getting-started"
    | "documentation"
    | "risk-management"
    | "audit"
    | "controls"
    | "people"
    | "operations";

export interface KBArticle {
    id: string;
    title: string;
    category: ArticleCategory;
    summary: string;
    readTime: string; // e.g. "5 min"
    sections: ArticleSection[];
    relatedArticles?: string[]; // IDs of related articles
}

export interface ArticleSection {
    heading: string;
    content: string; // supports simple markdown-like formatting
    type?: "text" | "checklist" | "warning" | "tip";
    items?: string[]; // for checklist type
}

export const categoryLabels: Record<ArticleCategory, { label: string; color: string; description: string }> = {
    "getting-started": {
        label: "Per Iniziare",
        color: "bg-blue-500",
        description: "I primi passi verso la certificazione ISO 27001",
    },
    documentation: {
        label: "Documentazione",
        color: "bg-purple-500",
        description: "Come creare e gestire i documenti obbligatori",
    },
    "risk-management": {
        label: "Gestione Rischi",
        color: "bg-red-500",
        description: "Valutazione e trattamento dei rischi informativi",
    },
    audit: {
        label: "Audit",
        color: "bg-orange-500",
        description: "Prepararsi agli audit interni ed esterni",
    },
    controls: {
        label: "Controlli",
        color: "bg-green-500",
        description: "Implementare i controlli dell'Annex A",
    },
    people: {
        label: "Persone",
        color: "bg-teal-500",
        description: "Competenze, formazione e consapevolezza",
    },
    operations: {
        label: "Operativita'",
        color: "bg-indigo-500",
        description: "Gestione quotidiana dell'ISMS",
    },
};

export const articles: KBArticle[] = [
    // ─── GETTING STARTED ─────────────────────────────────────────────
    {
        id: "what-is-iso27001",
        title: "Cos'e' l'ISO 27001 e perche' ti serve",
        category: "getting-started",
        summary:
            "Una guida introduttiva allo standard ISO 27001:2022, cosa richiede, e perche' e' importante per una PMI italiana.",
        readTime: "8 min",
        sections: [
            {
                heading: "Lo standard in breve",
                content:
                    "L'ISO 27001 e' lo standard internazionale per i Sistemi di Gestione della Sicurezza delle Informazioni (ISMS). Definisce un framework per proteggere le informazioni aziendali attraverso un approccio basato sul rischio. La versione 2022 ha aggiornato i controlli dell'Annex A da 114 a 93, riorganizzandoli in 4 temi: Organizzativi, Persone, Fisici e Tecnologici.",
                type: "text",
            },
            {
                heading: "Perche' una PMI dovrebbe certificarsi",
                content: "La certificazione porta vantaggi concreti:",
                type: "checklist",
                items: [
                    "Requisito per partecipare a gare e bandi (PA, grandi aziende)",
                    "Vantaggio competitivo rispetto ai concorrenti non certificati",
                    "Riduzione reale del rischio di incidenti di sicurezza",
                    "Conformita' al GDPR facilitata (molti controlli si sovrappongono)",
                    "Miglioramento dei processi interni e della consapevolezza del personale",
                ],
            },
            {
                heading: "Quanto tempo serve",
                content:
                    "Per una PMI tipica (10-50 dipendenti), il percorso di certificazione richiede generalmente 6-12 mesi. I fattori che influenzano la durata sono: la maturita' iniziale dei processi, le risorse dedicate, e la complessita' dell'ambito (scope). Non serve fare tutto perfetto al primo tentativo — l'ISO 27001 e' progettato per il miglioramento continuo.",
                type: "text",
            },
            {
                heading: "Attenzione",
                content:
                    "Non confondere ISO 27001 con ISO 27002. La 27001 e' lo standard certificabile con i requisiti obbligatori. La 27002 e' una guida di best practice per i controlli — utile ma non certificabile da sola.",
                type: "warning",
            },
        ],
        relatedArticles: ["certification-roadmap", "first-steps-isms"],
    },
    {
        id: "certification-roadmap",
        title: "Roadmap verso la certificazione: le 14 tappe",
        category: "getting-started",
        summary:
            "Le fasi chiave del percorso di certificazione ISO 27001, dalla definizione dello scope fino all'audit di certificazione.",
        readTime: "10 min",
        sections: [
            {
                heading: "Panoramica del percorso",
                content:
                    "Il percorso verso la certificazione ISO 27001 puo' essere suddiviso in 14 tappe principali, corrispondenti alle milestone della Compliance Timeline di questo sistema. Ogni tappa ha prerequisiti e deliverable specifici.",
                type: "text",
            },
            {
                heading: "Fase 1: Fondamenta (Mesi 1-2)",
                content: "Le prime attivita' sono:",
                type: "checklist",
                items: [
                    "Definire lo scope dell'ISMS (quali sedi, processi, sistemi includere)",
                    "Ottenere il commitment della direzione (lettera di impegno formale)",
                    "Scrivere e far approvare la Policy di Sicurezza delle Informazioni",
                    "Nominare il responsabile ISMS (non serve un CISO dedicato, puo' essere part-time)",
                    "Eseguire una Gap Analysis iniziale per capire dove siete",
                ],
            },
            {
                heading: "Fase 2: Risk Assessment e Controlli (Mesi 2-4)",
                content: "Il cuore del sistema:",
                type: "checklist",
                items: [
                    "Inventariare gli asset informativi (dati, sistemi, persone, sedi)",
                    "Definire la metodologia di risk assessment",
                    "Eseguire il risk assessment su tutti gli asset critici",
                    "Selezionare i controlli dell'Annex A e compilare la SoA",
                    "Creare il Piano di Trattamento del Rischio",
                ],
            },
            {
                heading: "Fase 3: Implementazione (Mesi 4-8)",
                content: "Mettere in pratica i controlli:",
                type: "checklist",
                items: [
                    "Implementare i controlli selezionati nella SoA",
                    "Creare la documentazione obbligatoria (procedure, istruzioni)",
                    "Formare il personale sulla sicurezza delle informazioni",
                    "Raccogliere le evidenze di implementazione",
                    "Condurre un audit interno completo",
                ],
            },
            {
                heading: "Fase 4: Certificazione (Mesi 8-12)",
                content: "La fase finale:",
                type: "checklist",
                items: [
                    "Risolvere le non-conformita' emerse dall'audit interno",
                    "Condurre il riesame della direzione",
                    "Audit di Stage 1 (documentale) dell'ente di certificazione",
                    "Risolvere eventuali osservazioni dello Stage 1",
                    "Audit di Stage 2 (sul campo) dell'ente di certificazione",
                ],
            },
            {
                heading: "Consiglio pratico",
                content:
                    "Non aspettare che tutto sia perfetto per prenotare l'audit di certificazione. Gli auditor si aspettano un sistema funzionante e in miglioramento, non la perfezione. Avere qualche NC minore e' normale e dimostra che il sistema di monitoraggio funziona.",
                type: "tip",
            },
        ],
        relatedArticles: ["what-is-iso27001", "first-steps-isms"],
    },
    {
        id: "first-steps-isms",
        title: "I primi passi con questo sistema GRC",
        category: "getting-started",
        summary:
            "Come usare efficacemente il GRC Manager per gestire il percorso verso la certificazione ISO 27001.",
        readTime: "6 min",
        sections: [
            {
                heading: "Ordine consigliato delle attivita'",
                content: "Per sfruttare al meglio il sistema, segui questo ordine:",
                type: "checklist",
                items: [
                    "Completa l'Onboarding Wizard (se non l'hai gia' fatto) per configurare lo scope",
                    "Importa gli asset tramite CSV Import (o inseriscili manualmente)",
                    "Esegui una Gap Analysis per capire il punto di partenza",
                    "Rivedi la SoA e definisci quali controlli sono applicabili",
                    "Inizia il Risk Assessment collegando i rischi agli asset",
                    "Implementa i controlli partendo da quelli organizzativi (A.5)",
                    "Carica le evidenze man mano che implementi i controlli",
                    "Usa la Timeline per monitorare l'avanzamento verso la certificazione",
                ],
            },
            {
                heading: "Funzionalita' chiave",
                content:
                    "Il sistema calcola automaticamente diversi indicatori: l'Audit Readiness Score nella Dashboard, i punteggi automatici nella Gap Analysis, e l'avanzamento delle milestone nella Timeline. Piu' dati inserisci, piu' accurati saranno questi indicatori. Le Notifiche (campanella in alto) ti avvisano di scadenze e azioni richieste.",
                type: "text",
            },
            {
                heading: "Suggerimento",
                content:
                    "Inizia con poco ma inizia subito. E' meglio avere 10 rischi ben valutati che 50 inseriti di fretta. L'auditor preferisce vedere un sistema compatto ma reale piuttosto che un database pieno di dati fittizi.",
                type: "tip",
            },
        ],
        relatedArticles: ["what-is-iso27001", "certification-roadmap"],
    },

    // ─── DOCUMENTATION ───────────────────────────────────────────────
    {
        id: "mandatory-documents",
        title: "I documenti obbligatori per la certificazione",
        category: "documentation",
        summary:
            "Lista completa dei documenti richiesti dall'ISO 27001:2022 con indicazioni pratiche su come scriverli.",
        readTime: "12 min",
        sections: [
            {
                heading: "Documenti obbligatori (clausole ISO)",
                content: "L'ISO 27001:2022 richiede espressamente questi documenti:",
                type: "checklist",
                items: [
                    "Ambito (scope) dell'ISMS (4.3)",
                    "Policy di Sicurezza delle Informazioni (5.2)",
                    "Processo di Risk Assessment (6.1.2)",
                    "Processo di Risk Treatment (6.1.3)",
                    "Statement of Applicability — SoA (6.1.3 d)",
                    "Piano di Trattamento del Rischio (6.2)",
                    "Obiettivi di sicurezza delle informazioni (6.2)",
                    "Evidenze di competenza (7.2)",
                    "Informazioni documentate necessarie per l'ISMS (7.5)",
                    "Pianificazione e controllo operativo (8.1)",
                    "Risultati del Risk Assessment (8.2)",
                    "Risultati del Risk Treatment (8.3)",
                    "Evidenze di monitoraggio e misurazione (9.1)",
                    "Programma di audit interno (9.2)",
                    "Risultati degli audit interni (9.2)",
                    "Risultati del riesame della direzione (9.3)",
                    "Non-conformita' e azioni correttive (10.1)",
                ],
            },
            {
                heading: "Documenti consigliati (non obbligatori ma utili)",
                content: "Questi documenti non sono esplicitamente richiesti ma sono best practice comuni:",
                type: "checklist",
                items: [
                    "Inventario degli asset (richiesto dal controllo A.5.9)",
                    "Policy di utilizzo accettabile (A.5.10)",
                    "Procedura di gestione incidenti (A.5.24-A.5.28)",
                    "Piano di Business Continuity (A.5.29-A.5.30)",
                    "Registro dei fornitori e relative valutazioni (A.5.19-A.5.23)",
                    "Registro delle formazioni erogate (A.6.3)",
                ],
            },
            {
                heading: "Consiglio pratico",
                content:
                    "Non serve creare documenti lunghissimi. Una policy di 2-3 pagine chiare e' meglio di un documento di 30 pagine che nessuno legge. L'auditor valuta se i documenti sono effettivi, non la loro lunghezza. Usa i template disponibili come punto di partenza.",
                type: "tip",
            },
        ],
        relatedArticles: ["document-workflow", "soa-guide"],
    },
    {
        id: "document-workflow",
        title: "Come gestire il ciclo di vita dei documenti",
        category: "documentation",
        summary:
            "Il workflow di approvazione documentale: dalla bozza alla pubblicazione, passando per la revisione.",
        readTime: "5 min",
        sections: [
            {
                heading: "Il workflow in 5 stati",
                content:
                    "Ogni documento nel sistema segue un workflow preciso: DRAFT (bozza iniziale) → REVIEW (assegnato a un revisore) → APPROVED (approvato dal revisore) → PUBLISHED (pubblicato e distribuito). Un documento puo' anche essere ARCHIVED quando non e' piu' attuale. Da ogni stato e' possibile tornare a DRAFT per rework.",
                type: "text",
            },
            {
                heading: "Best practice per la gestione documentale",
                content: "",
                type: "checklist",
                items: [
                    "Assegna sempre un revisore diverso dall'autore del documento",
                    "Mantieni il versioning coerente (il sistema lo fa automaticamente)",
                    "Rivedi i documenti almeno una volta l'anno (imposta promemoria)",
                    "Collega i documenti ai controlli pertinenti per facilitare gli audit",
                    "Usa il campo 'Google Drive URL' se i documenti completi sono in cloud",
                ],
            },
            {
                heading: "Attenzione",
                content:
                    "L'auditor verifichera' che i documenti siano approvati da persone autorizzate, che siano aggiornati, e che il personale pertinente ne sia a conoscenza. Il sistema traccia tutto questo automaticamente.",
                type: "warning",
            },
        ],
        relatedArticles: ["mandatory-documents"],
    },

    // ─── RISK MANAGEMENT ─────────────────────────────────────────────
    {
        id: "risk-assessment-guide",
        title: "Come condurre un Risk Assessment efficace",
        category: "risk-management",
        summary:
            "Guida pratica alla valutazione dei rischi: dalla identificazione delle minacce alla determinazione del livello di rischio.",
        readTime: "10 min",
        sections: [
            {
                heading: "La metodologia in 5 step",
                content: "Il risk assessment ISO 27001 segue questi passaggi:",
                type: "checklist",
                items: [
                    "Identificare gli asset informativi (cosa devo proteggere?)",
                    "Identificare le minacce per ogni asset (cosa potrebbe andare storto?)",
                    "Identificare le vulnerabilita' (quali debolezze possono essere sfruttate?)",
                    "Valutare probabilita' e impatto (quanto e' probabile e quanto e' grave?)",
                    "Determinare il livello di rischio e decidere il trattamento",
                ],
            },
            {
                heading: "La scala di valutazione",
                content:
                    "Il sistema usa una scala 1-5 sia per la probabilita' che per l'impatto. Il punteggio di rischio e' il prodotto dei due valori (1-25). I livelli risultanti sono: Basso (1-5), Medio (6-14), Alto (15-19), Critico (20-25). La direzione deve definire la soglia di accettazione del rischio — tipicamente i rischi con score >= 15 richiedono azione.",
                type: "text",
            },
            {
                heading: "Le 4 opzioni di trattamento",
                content:
                    "Per ogni rischio sopra la soglia di accettazione, scegli una strategia: MITIGARE (applica controlli per ridurre probabilita' o impatto), ACCETTARE (il rischio e' tollerabile con le attuali contromisure), TRASFERIRE (passa il rischio a terzi, es. assicurazione cyber), EVITARE (elimina l'attivita' che genera il rischio). Per ogni rischio mitigato, collega i controlli dell'Annex A pertinenti.",
                type: "text",
            },
            {
                heading: "Suggerimento per PMI",
                content:
                    "Non serve analizzare centinaia di rischi. Concentrati sui 15-30 rischi piu' significativi per il tuo business. Per una PMI, i rischi tipici includono: ransomware, phishing, perdita di dati, accesso non autorizzato, indisponibilita' dei sistemi, errore umano, e rischi legati ai fornitori cloud.",
                type: "tip",
            },
        ],
        relatedArticles: ["risk-treatment-plan", "risk-review-process"],
    },
    {
        id: "risk-treatment-plan",
        title: "Creare un Piano di Trattamento del Rischio",
        category: "risk-management",
        summary:
            "Come trasformare il risk assessment in un piano d'azione concreto con priorita', responsabili e scadenze.",
        readTime: "7 min",
        sections: [
            {
                heading: "Dal rischio all'azione",
                content:
                    "Il Piano di Trattamento del Rischio (RTP) e' il documento che traduce i risultati del risk assessment in azioni concrete. Per ogni rischio che richiede trattamento, il piano specifica: quali controlli applicare, chi e' responsabile, entro quando, e quali risorse servono. Nel sistema GRC, questo si realizza collegando i rischi ai controlli dell'Annex A e tracciando l'implementazione dei controlli.",
                type: "text",
            },
            {
                heading: "Elementi del piano per ogni rischio",
                content: "",
                type: "checklist",
                items: [
                    "Identificativo del rischio e descrizione",
                    "Opzione di trattamento scelta (mitigare, trasferire, evitare, accettare)",
                    "Controlli selezionati dall'Annex A",
                    "Responsabile dell'implementazione (risk owner)",
                    "Data target di completamento",
                    "Rischio residuo atteso dopo il trattamento",
                    "Stato di avanzamento",
                ],
            },
            {
                heading: "Consiglio pratico",
                content:
                    "Dai priorita' ai rischi con score piu' alto e ai controlli che coprono piu' rischi contemporaneamente. Ad esempio, implementare una soluzione di backup (A.8.13) riduce il rischio per ransomware, guasto hardware e errore umano allo stesso tempo.",
                type: "tip",
            },
        ],
        relatedArticles: ["risk-assessment-guide"],
    },
    {
        id: "risk-review-process",
        title: "Revisione periodica dei rischi",
        category: "risk-management",
        summary:
            "Come e quando rivedere i rischi per mantenere il registro aggiornato e il sistema efficace.",
        readTime: "4 min",
        sections: [
            {
                heading: "Quando rivedere i rischi",
                content:
                    "I rischi devono essere rivisti: periodicamente (almeno ogni 6 mesi per i rischi critici/alti, annualmente per gli altri), dopo incidenti di sicurezza, quando cambiano i processi aziendali o i sistemi IT, quando cambiano le minacce esterne (es. nuova vulnerabilita' critica), e durante il riesame della direzione.",
                type: "text",
            },
            {
                heading: "Cosa verificare durante la revisione",
                content: "",
                type: "checklist",
                items: [
                    "La probabilita' e' ancora corretta? (sono cambiate le circostanze?)",
                    "L'impatto e' ancora lo stesso? (sono cambiate le dipendenze?)",
                    "I controlli di mitigazione sono efficaci? (ci sono stati incidenti?)",
                    "Ci sono nuovi rischi da aggiungere al registro?",
                    "Ci sono rischi che non sono piu' rilevanti?",
                ],
            },
            {
                heading: "Nel sistema",
                content:
                    "Usa il pulsante 'Review' nella pagina Rischi per marcare un rischio come rivisto. Il sistema traccia la data dell'ultima revisione e chi l'ha effettuata. Le notifiche ti avvisano quando un rischio e' in scadenza di revisione.",
                type: "tip",
            },
        ],
        relatedArticles: ["risk-assessment-guide", "risk-treatment-plan"],
    },

    // ─── AUDIT ───────────────────────────────────────────────────────
    {
        id: "internal-audit-guide",
        title: "Come condurre un audit interno efficace",
        category: "audit",
        summary:
            "Guida pratica per pianificare ed eseguire audit interni ISO 27001, inclusi checklist e consigli per PMI.",
        readTime: "12 min",
        sections: [
            {
                heading: "Perche' l'audit interno e' fondamentale",
                content:
                    "L'audit interno e' obbligatorio (clausola 9.2) e deve essere condotto almeno una volta prima dell'audit di certificazione. Serve a verificare che il tuo ISMS sia conforme ai requisiti ISO 27001 e che sia effettivamente implementato e mantenuto. Non vederlo come un adempimento burocratico ma come un'opportunita' per trovare e correggere i problemi prima che li trovi l'auditor esterno.",
                type: "text",
            },
            {
                heading: "Pianificazione dell'audit",
                content: "",
                type: "checklist",
                items: [
                    "Definisci l'ambito: quali clausole/controlli verificare",
                    "Scegli l'auditor: deve essere indipendente (non puo' auditare il proprio lavoro)",
                    "Prepara il programma: date, intervistati, documenti da verificare",
                    "Comunica il piano ai responsabili delle aree da auditare",
                    "Prepara le checklist basate sulle clausole ISO e sui controlli Annex A",
                ],
            },
            {
                heading: "Durante l'audit",
                content: "",
                type: "checklist",
                items: [
                    "Verifica che la documentazione sia aggiornata e approvata",
                    "Intervista il personale per verificare che conosca le procedure",
                    "Verifica le evidenze di implementazione dei controlli",
                    "Cerca discrepanze tra documentazione e pratica reale",
                    "Classifica ogni finding: Osservazione, NC Minore, NC Maggiore, Opportunita'",
                ],
            },
            {
                heading: "Suggerimento per PMI",
                content:
                    "Se non hai competenze interne per l'audit, puoi rivolgerti a un consulente esterno. Costa meno di quanto pensi e un audit interno ben fatto puo' fare la differenza tra passare o fallire l'audit di certificazione. In alternativa, forma una persona interna con un corso di Lead Auditor ISO 27001.",
                type: "tip",
            },
        ],
        relatedArticles: ["certification-audit-prep", "nc-management"],
    },
    {
        id: "certification-audit-prep",
        title: "Prepararsi all'audit di certificazione",
        category: "audit",
        summary:
            "Cosa aspettarsi dall'audit di Stage 1 e Stage 2 e come prepararsi per massimizzare le probabilita' di successo.",
        readTime: "10 min",
        sections: [
            {
                heading: "Stage 1: Audit documentale",
                content:
                    "L'audit di Stage 1 e' una revisione documentale. L'auditor verifica che tu abbia: tutti i documenti obbligatori, una SoA compilata, il risk assessment completato, il piano di trattamento del rischio, e che il sistema sia pronto per lo Stage 2. Tipicamente dura 1 giorno per una PMI. L'auditor produrra' un report con eventuali osservazioni da risolvere prima dello Stage 2.",
                type: "text",
            },
            {
                heading: "Stage 2: Audit sul campo",
                content:
                    "L'audit di Stage 2 verifica l'implementazione reale. L'auditor intervista il personale, verifica le evidenze, osserva i processi in azione. Tipicamente dura 2-3 giorni per una PMI. L'auditor puo' emettere NC minori (da risolvere entro 90 giorni) o NC maggiori (bloccanti per la certificazione).",
                type: "text",
            },
            {
                heading: "Checklist di preparazione pre-audit",
                content: "",
                type: "checklist",
                items: [
                    "Tutti i documenti obbligatori sono scritti, approvati e pubblicati",
                    "La SoA e' completa con giustificazioni per le esclusioni",
                    "Il risk assessment copre tutti gli asset critici",
                    "I controlli selezionati hanno evidenze di implementazione",
                    "L'audit interno e' stato condotto e le NC sono state gestite",
                    "Il riesame della direzione e' stato condotto",
                    "Il personale e' stato formato e sa rispondere alle domande base",
                    "Le procedure chiave sono documentate e conosciute dagli operatori",
                ],
            },
            {
                heading: "Attenzione",
                content:
                    "L'auditor NON si aspetta la perfezione. Si aspetta un sistema che funziona, che sia in grado di identificare i problemi e di risolverli. Avere qualche NC minore dall'audit interno e averla gestita correttamente e' POSITIVO — dimostra che il sistema di monitoraggio funziona.",
                type: "warning",
            },
        ],
        relatedArticles: ["internal-audit-guide", "nc-management"],
    },
    {
        id: "nc-management",
        title: "Gestire le Non-Conformita' in modo efficace",
        category: "audit",
        summary:
            "Il processo di gestione delle NC: dalla segnalazione alla chiusura, con analisi della causa radice e verifica di efficacia.",
        readTime: "7 min",
        sections: [
            {
                heading: "Il workflow delle NC",
                content:
                    "Una Non-Conformita' segue 6 step: OPEN (identificata) → INVESTIGATION (analisi della causa radice) → ACTION_PLANNED (azione correttiva definita) → ACTION_IMPLEMENTED (azione messa in pratica) → VERIFIED (verifica di efficacia) → CLOSED. Ogni step ha un responsabile e una scadenza.",
                type: "text",
            },
            {
                heading: "L'analisi della causa radice",
                content:
                    "La causa radice e' il PERCHE' fondamentale della non-conformita'. Non e' sufficiente correggere il sintomo — bisogna capire perche' e' successo e prevenire che si ripeta. Tecnica dei '5 Perche'': continua a chiederti 'perche'?' fino a trovare la causa vera. Esempio: 'Perche' il backup e' fallito?' → 'Perche' il disco era pieno' → 'Perche' nessuno monitorava lo spazio' → 'Perche' non c'era un alert automatico' → Causa radice: mancanza di monitoraggio dello storage.",
                type: "text",
            },
            {
                heading: "Azioni correttive vs. preventive",
                content:
                    "L'azione correttiva risolve il problema specifico (es. configurare l'alert sullo storage). L'azione preventiva impedisce che problemi simili si verifichino altrove (es. implementare monitoring su tutti i sistemi critici). L'ISO 27001 richiede entrambe.",
                type: "text",
            },
            {
                heading: "Suggerimento",
                content:
                    "Documenta le NC in modo dettagliato nel sistema. L'auditor esterno verifichera' che le NC dell'audit interno siano state gestite correttamente. Una NC ben gestita e' una dimostrazione di maturita' del tuo ISMS.",
                type: "tip",
            },
        ],
        relatedArticles: ["internal-audit-guide", "certification-audit-prep"],
    },

    // ─── CONTROLS ────────────────────────────────────────────────────
    {
        id: "soa-guide",
        title: "Come compilare la Statement of Applicability",
        category: "controls",
        summary:
            "Guida pratica alla compilazione della SoA: come decidere l'applicabilita' e scrivere giustificazioni convincenti.",
        readTime: "8 min",
        sections: [
            {
                heading: "Cos'e' la SoA e perche' e' importante",
                content:
                    "La Statement of Applicability (SoA) e' uno dei documenti piu' importanti dell'ISMS. Elenca tutti i 93 controlli dell'Annex A e per ciascuno indica: se e' applicabile o meno, la giustificazione per l'inclusione o esclusione, e lo stato di implementazione. L'auditor la usa come 'mappa' per verificare il tuo ISMS.",
                type: "text",
            },
            {
                heading: "Quando un controllo e' applicabile",
                content: "Un controllo e' applicabile se:",
                type: "checklist",
                items: [
                    "E' collegato a un rischio identificato nel risk assessment",
                    "E' un requisito legale o contrattuale (es. GDPR, requisiti clienti)",
                    "E' una best practice necessaria per il tuo contesto operativo",
                    "La sua esclusione non e' giustificabile date le circostanze",
                ],
            },
            {
                heading: "Come scrivere giustificazioni per le esclusioni",
                content:
                    "Per ogni controllo non applicabile, serve una giustificazione concreta. Esempi validi: 'A.7.3 (Securing offices, rooms, and facilities): Non applicabile — l'azienda opera interamente in modalita' remota senza uffici fisici.' Esempi NON validi: 'Non serve', 'Non rilevante', 'Troppo costoso' (il costo non e' una giustificazione valida per l'esclusione).",
                type: "text",
            },
            {
                heading: "Attenzione",
                content:
                    "Nella pratica, la maggior parte dei 93 controlli sara' applicabile per una PMI tipica. E' normale avere 80-90 controlli applicabili. Se ne escludi piu' di 20, l'auditor potrebbe chiedere spiegazioni dettagliate.",
                type: "warning",
            },
        ],
        relatedArticles: ["mandatory-documents", "controls-priority"],
    },
    {
        id: "controls-priority",
        title: "Prioritizzare l'implementazione dei controlli",
        category: "controls",
        summary:
            "Quali controlli implementare per primi e come organizzare il lavoro in modo efficiente per una PMI.",
        readTime: "8 min",
        sections: [
            {
                heading: "Criteri di prioritizzazione",
                content:
                    "Non tutti i 93 controlli hanno lo stesso peso. Per una PMI, conviene prioritizzare in base a: rischi identificati (i controlli che mitigano i rischi piu' alti vanno prima), facilita' di implementazione (quick wins per dimostrare progresso), impatto sulla sicurezza reale, e requisiti dell'auditor (alcuni controlli sono verificati piu' frequentemente).",
                type: "text",
            },
            {
                heading: "I 10 controlli da implementare per primi",
                content: "",
                type: "checklist",
                items: [
                    "A.5.1 — Policy di sicurezza (fondamentale, richiesta per tutto il resto)",
                    "A.5.2 — Ruoli e responsabilita' (chi fa cosa nell'ISMS)",
                    "A.5.9 — Inventario asset (base per il risk assessment)",
                    "A.5.10 — Uso accettabile delle informazioni (policy per il personale)",
                    "A.6.3 — Consapevolezza sicurezza (formazione base per tutti)",
                    "A.8.1 — Dispositivi utente (policy BYOD, cifratura, antivirus)",
                    "A.8.5 — Autenticazione sicura (MFA, password policy)",
                    "A.8.7 — Protezione malware (antivirus/EDR aggiornato)",
                    "A.8.13 — Backup (strategia 3-2-1, test periodici)",
                    "A.8.24 — Uso della crittografia (cifratura dati a riposo e in transito)",
                ],
            },
            {
                heading: "Suggerimento",
                content:
                    "Usa la pagina 'Implementation Guide' nel dettaglio di ogni controllo per avere istruzioni passo-passo, esempi di evidenze e stima del tempo necessario. I controlli marcati come 'EASY' sono un buon punto di partenza.",
                type: "tip",
            },
        ],
        relatedArticles: ["soa-guide"],
    },

    // ─── PEOPLE ──────────────────────────────────────────────────────
    {
        id: "security-awareness",
        title: "Formazione e consapevolezza del personale",
        category: "people",
        summary:
            "Come organizzare un programma di security awareness efficace e conforme ai requisiti ISO 27001.",
        readTime: "7 min",
        sections: [
            {
                heading: "Cosa richiede la norma",
                content:
                    "L'ISO 27001 richiede che tutto il personale sia consapevole della policy di sicurezza, del proprio contributo all'ISMS, e delle conseguenze della non-conformita' (clausola 7.3). Inoltre, il controllo A.6.3 richiede un programma di sensibilizzazione e formazione periodico.",
                type: "text",
            },
            {
                heading: "Programma minimo per una PMI",
                content: "",
                type: "checklist",
                items: [
                    "Sessione iniziale di onboarding sicurezza per i nuovi assunti (30 min)",
                    "Training annuale per tutto il personale (1-2 ore): policy, phishing, password, incidenti",
                    "Simulazione phishing trimestrale (servizi gratuiti disponibili online)",
                    "Comunicazioni periodiche (email/newsletter) su minacce attuali",
                    "Formazione specifica per ruoli privilegiati (admin IT, sviluppatori)",
                    "Test finale per verificare la comprensione (quiz semplice)",
                ],
            },
            {
                heading: "Evidenze da raccogliere",
                content: "",
                type: "checklist",
                items: [
                    "Registro delle presenze alle sessioni formative (o log di completamento e-learning)",
                    "Materiale formativo utilizzato (slide, video, quiz)",
                    "Risultati dei test/quiz",
                    "Report delle simulazioni di phishing",
                    "Firme di presa visione della policy di sicurezza",
                ],
            },
            {
                heading: "Suggerimento",
                content:
                    "Per una PMI, non serve un LMS costoso. Un semplice PDF con le slide, un modulo Google Forms per il quiz, e un foglio Excel per le presenze sono sufficienti come punto di partenza. L'importante e' la sostanza, non lo strumento.",
                type: "tip",
            },
        ],
        relatedArticles: ["mandatory-documents"],
    },

    // ─── OPERATIONS ──────────────────────────────────────────────────
    {
        id: "management-review-guide",
        title: "Come condurre il Riesame della Direzione",
        category: "operations",
        summary:
            "Guida pratica al riesame della direzione: input richiesti, formato, decisioni da documentare.",
        readTime: "6 min",
        sections: [
            {
                heading: "Cos'e' e quando farlo",
                content:
                    "Il riesame della direzione (clausola 9.3) e' una riunione formale in cui il top management valuta lo stato dell'ISMS. Deve essere condotto almeno annualmente, ma per il primo anno e' consigliato farlo ogni 6 mesi. Il sistema GRC genera automaticamente uno snapshot dei dati al momento della creazione del riesame.",
                type: "text",
            },
            {
                heading: "Input obbligatori da considerare",
                content: "",
                type: "checklist",
                items: [
                    "Stato delle azioni dai riesami precedenti",
                    "Cambiamenti nel contesto esterno/interno rilevanti per l'ISMS",
                    "Feedback sulle prestazioni di sicurezza (incidenti, NC, audit, indicatori)",
                    "Feedback delle parti interessate",
                    "Risultati del risk assessment e stato del piano di trattamento",
                    "Opportunita' di miglioramento continuo",
                ],
            },
            {
                heading: "Output da documentare",
                content: "",
                type: "checklist",
                items: [
                    "Decisioni su modifiche all'ISMS (se necessarie)",
                    "Azioni di miglioramento con responsabili e scadenze",
                    "Risorse necessarie (budget, personale, strumenti)",
                    "Data del prossimo riesame",
                ],
            },
            {
                heading: "Consiglio pratico",
                content:
                    "In una PMI, il riesame della direzione puo' essere una riunione di 1-2 ore con il titolare/CEO e i responsabili chiave. Non serve un evento formale con 20 persone. L'importante e' che le decisioni siano documentate e tracciate.",
                type: "tip",
            },
        ],
        relatedArticles: ["certification-roadmap"],
    },
    {
        id: "continuous-improvement",
        title: "Miglioramento continuo dell'ISMS",
        category: "operations",
        summary:
            "Come mantenere e migliorare il sistema nel tempo dopo la certificazione iniziale.",
        readTime: "5 min",
        sections: [
            {
                heading: "Il ciclo PDCA",
                content:
                    "L'ISO 27001 e' basato sul ciclo Plan-Do-Check-Act (PDCA). Plan: stabilisci obiettivi e processi. Do: implementa i processi. Check: monitora e misura (audit, KPI, incidenti). Act: prendi azioni per migliorare. Questo ciclo si applica a tutto l'ISMS, non solo alla fase iniziale di certificazione.",
                type: "text",
            },
            {
                heading: "Attivita' ricorrenti dopo la certificazione",
                content: "",
                type: "checklist",
                items: [
                    "Revisione periodica dei rischi (semestrale per critici, annuale per altri)",
                    "Audit interno annuale (come minimo)",
                    "Riesame della direzione (almeno annuale)",
                    "Aggiornamento documentazione (quando cambiano i processi)",
                    "Formazione del personale (annuale + nuovi assunti)",
                    "Gestione incidenti e NC (continua)",
                    "Audit di sorveglianza dell'ente di certificazione (annuale)",
                    "Rinnovo certificazione ogni 3 anni (audit completo)",
                ],
            },
            {
                heading: "Suggerimento",
                content:
                    "Usa la Dashboard del sistema GRC come strumento di monitoraggio continuo. L'Audit Readiness Score ti da' un'indicazione immediata della salute del tuo ISMS. Le notifiche ti avvisano delle scadenze. La Gap Analysis ti permette di misurare i progressi nel tempo.",
                type: "tip",
            },
        ],
        relatedArticles: ["management-review-guide", "internal-audit-guide"],
    },
];
