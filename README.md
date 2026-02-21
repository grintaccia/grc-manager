# GRC Manager — ISO 27001

Piattaforma GRC (Governance, Risk & Compliance) per la gestione della certificazione **ISO 27001**, pensata per **PMI** che affrontano il percorso di certificazione per la prima volta.

Stack: **FastAPI + React 19 + PostgreSQL 16**, interamente containerizzata con Docker Compose, servita tramite Nginx reverse proxy.

---

## Screenshots

|  |  |
|:-:|:-:|
| ![Screen 01](docs/screenshots/screen-01.png) | ![Screen 02](docs/screenshots/screen-02.png) |
| ![Screen 03](docs/screenshots/screen-03.png) | ![Screen 04](docs/screenshots/screen-04.png) |
| ![Screen 05](docs/screenshots/screen-05.png) | ![Screen 06](docs/screenshots/screen-06.png) |
| ![Screen 07](docs/screenshots/screen-07.png) | ![Screen 08](docs/screenshots/screen-08.png) |
| ![Screen 09](docs/screenshots/screen-09.png) | ![Screen 10](docs/screenshots/screen-10.png) |
| ![Screen 11](docs/screenshots/screen-11.png) | ![Screen 12](docs/screenshots/screen-12.png) |
| ![Screen 13](docs/screenshots/screen-13.png) | ![Screen 14](docs/screenshots/screen-14.png) |
| ![Screen 15](docs/screenshots/screen-15.png) | ![Screen 16](docs/screenshots/screen-16.png) |
| ![Screen 17](docs/screenshots/screen-17.png) | ![Screen 18](docs/screenshots/screen-18.png) |
| ![Screen 19](docs/screenshots/screen-19.png) | ![Screen 20](docs/screenshots/screen-20.png) |
| ![Screen 21](docs/screenshots/screen-21.png) | ![Screen 22](docs/screenshots/screen-22.png) |
| ![Screen 23](docs/screenshots/screen-23.png) | ![Screen 24](docs/screenshots/screen-24.png) |
| ![Screen 25](docs/screenshots/screen-25.png) | ![Screen 26](docs/screenshots/screen-26.png) |
| ![Screen 27](docs/screenshots/screen-27.png) | ![Screen 28](docs/screenshots/screen-28.png) |
| ![Screen 29](docs/screenshots/screen-29.png) | ![Screen 30](docs/screenshots/screen-30.png) |

---

## Indice

- [Screenshots](#screenshots)
- [Prerequisiti](#prerequisiti)
- [Quick Start (localhost)](#quick-start-localhost)
- [Architettura](#architettura)
- [Struttura del progetto](#struttura-del-progetto)
- [Configurazione](#configurazione)
- [Deploy su server (VPN / IP privato)](#deploy-su-server-vpn--ip-privato)
- [Google SSO (Workspace)](#google-sso-workspace)
- [OpenAI (funzionalita AI)](#openai-funzionalita-ai)
- [Utenti e ruoli](#utenti-e-ruoli)
- [Moduli funzionali](#moduli-funzionali)
- [API Reference](#api-reference)
- [Comandi utili](#comandi-utili)
- [Backup e restore](#backup-e-restore)
- [Troubleshooting](#troubleshooting)

---

## Prerequisiti

| Componente       | Versione minima |
|------------------|-----------------|
| Docker           | 24+             |
| Docker Compose   | v2              |
| Git              | 2.x             |
| Browser moderno  | Chrome / Firefox / Edge |

Non serve installare Python, Node.js o PostgreSQL in locale: tutto gira nei container.

---

## Quick Start (localhost)

```bash
# 1. Clona il repository
git clone https://github.com/grintaccia/grc-manager.git "GRC Manager"
cd "GRC Manager"

# 2. Crea il file .env a partire dall'esempio
cp .env.example .env
# Modifica .env con le tue credenziali (vedi sezione Configurazione)

# 3. Build e avvio
./rebuild.sh all

# 4. Apri il browser
open http://localhost
```

**Credenziali di default:**

| Campo    | Valore              |
|----------|---------------------|
| Email    | `admin@example.com` |
| Password | `admin123`          |

Servizi esposti:

| Servizio        | URL                          |
|-----------------|------------------------------|
| App (Nginx)     | http://localhost              |
| API Docs (Swagger) | http://localhost/docs      |
| API Docs (ReDoc)   | http://localhost:8000/redoc |
| Backend diretto | http://localhost:8000        |
| Frontend diretto| http://localhost:3000         |

---

## Architettura

```
Browser
  |
  v
Nginx (:80)
  |--- /api/*    -->  FastAPI backend (:8000)
  |--- /docs     -->  Swagger UI
  |--- /*        -->  React frontend (:3000, Vite dev server)
  
FastAPI --> PostgreSQL 16 (:5432)
```

**Backend:** Python 3.11 (Docker), FastAPI, SQLAlchemy 2.0, Alembic (migrazioni), fpdf2 (PDF), google-auth (SSO)

**Frontend:** React 19, Vite 7, TypeScript, Tailwind CSS 3, shadcn/ui, Zustand (auth state), TanStack React Query (server state), react-hook-form + Zod (form validation), Recharts (grafici), Sonner (toast notifications)

**Database:** PostgreSQL 16 Alpine, 22+ modelli, 93 controlli Annex A pre-caricati, 14 milestone di compliance pre-caricate

---

## Struttura del progetto

```
GRC Manager/
|-- .env                    # Variabili d'ambiente (NON committare)
|-- .env.example            # Template variabili d'ambiente
|-- docker-compose.yml      # Orchestrazione container
|-- rebuild.sh              # Script di rebuild Docker
|
|-- backend/
|   |-- main.py             # Entry point FastAPI, registrazione router
|   |-- config.py           # Settings (pydantic-settings, legge .env)
|   |-- models.py           # 22+ modelli SQLAlchemy + enum
|   |-- schemas.py          # Schemi Pydantic (request/response)
|   |-- database.py         # Engine, SessionLocal, Base, get_db
|   |-- auth.py             # Hash password, creazione JWT
|   |-- dependencies.py     # Dependency injection (current_user, admin_user)
|   |-- init_db.py          # Seed: admin user, controlli, milestone, guidance
|   |-- ai_service.py       # Servizio OpenAI (opzionale)
|   |-- Dockerfile
|   |-- requirements.txt
|   |-- alembic/            # Migrazioni database
|   |-- routers/            # 30+ router FastAPI
|   |   |-- auth.py         # Login (POST /api/token), Google OAuth
|   |   |-- users.py        # CRUD utenti + cambio password
|   |   |-- dashboard.py    # Statistiche dashboard
|   |   |-- controls.py     # Controlli ISO 27001
|   |   |-- risks.py        # Registro rischi
|   |   |-- assets.py       # Asset informativi
|   |   |-- audits.py       # Audit interni + findings
|   |   |-- incidents.py    # Gestione incidenti
|   |   |-- bcp.py          # Business Continuity
|   |   |-- reports.py      # 11 endpoint PDF export
|   |   |-- backup.py       # Export/import JSON completo
|   |   |-- ...             # (altri moduli)
|   |-- seed_data.py        # Dati demo (seed opzionale)
|   |-- uploads/            # File caricati (evidence, documenti)
|
|-- frontend/
|   |-- .env                # Variabili Vite (VITE_*)
|   |-- Dockerfile
|   |-- package.json
|   |-- src/
|   |   |-- App.tsx         # Router, layout, route definitions
|   |   |-- main.tsx        # Entry point React
|   |   |-- lib/
|   |   |   |-- api.ts      # Istanza Axios (baseURL: /api)
|   |   |   |-- auth.ts     # Token management (localStorage)
|   |   |-- hooks/
|   |   |   |-- useAuth.ts  # Zustand store (login, logout, fetchUser)
|   |   |-- types/
|   |   |   |-- index.ts    # Interfacce TypeScript (~600 righe)
|   |   |-- pages/          # 28 pagine
|   |   |-- components/     # Componenti organizzati per modulo
|   |   |   |-- layout/     # Header, Sidebar
|   |   |   |-- ui/         # shadcn/ui components
|   |   |   |-- dashboard/  # Widget dashboard
|   |   |   |-- ...         # (un folder per modulo)
|
|-- nginx/
|   |-- nginx.conf          # Configurazione reverse proxy
```

---

## Configurazione

### File `.env` (root del progetto)

Questo file e' letto dal backend (via Docker) e da Docker Compose.

```env
# ── Database ─────────────────────────────────────────────
POSTGRES_USER=postgres
POSTGRES_PASSWORD=una_password_sicura
POSTGRES_DB=grc_db

# ── Backend Security ─────────────────────────────────────
SECRET_KEY=genera_una_chiave_segreta_lunga_e_casuale
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# ── Google OAuth (opzionale, vedi sezione dedicata) ──────
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# ── OpenAI (opzionale, vedi sezione dedicata) ────────────
# OPENAI_API_KEY=sk-...
# OPENAI_MODEL=gpt-4o-mini
```

> **Generare SECRET_KEY:**
> ```bash
> python3 -c "import secrets; print(secrets.token_urlsafe(64))"
> ```
> oppure:
> ```bash
> openssl rand -base64 64
> ```

### File `frontend/.env`

Questo file e' letto da Vite al build time.

```env
VITE_API_URL=http://localhost/api
VITE_GOOGLE_CLIENT_ID=
```

> **Importante:** Le variabili `VITE_*` vengono incorporate nel bundle JavaScript al momento del build. Dopo ogni modifica serve un rebuild del frontend (`./rebuild.sh frontend`).

---

## Deploy su server (VPN / IP privato)

Quando sposti l'applicazione da localhost a un server raggiungibile via VPN su IP privato (es. `10.0.1.50`), segui questi passaggi:

### 1. Trasferire i file

```bash
# Da locale al server (via SCP o rsync)
rsync -avz --exclude='node_modules' --exclude='__pycache__' \
  --exclude='.git' --exclude='venv' --exclude='postgres_data' \
  "GRC Manager/" user@10.0.1.50:/opt/grc-manager/
```

### 2. Aggiornare `.env` (root)

```env
POSTGRES_PASSWORD=password_sicura_per_produzione
SECRET_KEY=chiave_segreta_diversa_da_dev
```

### 3. Aggiornare `frontend/.env`

Sostituire `localhost` con l'IP del server:

```env
VITE_API_URL=http://10.0.1.50/api
VITE_GOOGLE_CLIENT_ID=il_tuo_client_id.apps.googleusercontent.com
```

### 4. Aggiornare CORS nel backend

In `backend/main.py`, aggiungere l'IP del server alla lista `origins`:

```python
origins = [
    "http://localhost:3000",
    "http://localhost:5173",
    "http://localhost",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
    "http://10.0.1.50",          # <-- aggiungere
    # "https://10.0.1.50",       # <-- se usi HTTPS
]
```

### 5. Aggiornare `docker-compose.yml` (opzionale)

Se non vuoi esporre le porte interne al di fuori del server, rimuovi i `ports` di backend e frontend e lascia solo Nginx:

```yaml
services:
  postgres:
    # ... rimuovi "ports: - 5432:5432"
  backend:
    # ... rimuovi "ports: - 8000:8000"
  frontend:
    # ... rimuovi "ports: - 3000:3000"
  nginx:
    ports:
      - "80:80"
    # oppure su una porta specifica: - "8080:80"
```

### 6. Build e avvio

```bash
./rebuild.sh all
```

### 7. Verifica

```bash
# Dal server stesso
curl http://localhost/api/docs

# Da un client VPN
curl http://10.0.1.50/api/docs
```

### Note per ambienti con HTTPS

Se in futuro vorrai aggiungere HTTPS (consigliato anche in rete privata):

- Opzione A: Termina TLS su Nginx con certificato self-signed o CA interna
- Opzione B: Metti un reverse proxy (Traefik, Caddy) davanti a Nginx
- Ricorda di aggiornare tutti gli URL (`VITE_API_URL`, CORS origins, Google OAuth redirect URIs) da `http://` a `https://`

---

## Google SSO (Workspace)

L'applicazione supporta il login tramite Google Sign-In (Google Identity Services). Gli utenti che effettuano il login con Google vengono **auto-creati** con ruolo `VIEWER`.

### Prerequisiti

- Un account Google Cloud con un progetto attivo
- L'app non necessita di `GOOGLE_CLIENT_SECRET` (solo il Client ID e' usato per la verifica del token ID lato backend)

### Configurazione passo-passo

#### 1. Creare le credenziali OAuth 2.0

1. Vai su [Google Cloud Console](https://console.cloud.google.com/)
2. Seleziona o crea un progetto
3. Vai a **APIs & Services > Credentials**
4. Clicca **Create Credentials > OAuth 2.0 Client ID**
5. Tipo: **Web application**
6. Nome: `GRC Manager` (o a piacere)

#### 2. Configurare le Authorized JavaScript Origins

Aggiungi **tutti** gli URL da cui l'app sara' accessibile:

| Ambiente   | Origin                    |
|------------|---------------------------|
| Localhost  | `http://localhost`         |
| Server VPN | `http://10.0.1.50`        |
| HTTPS      | `https://grc.tuodominio.local` |

> **Nota:** Google richiede origini **senza porta** se e' la porta standard (80/443). Se usi una porta custom (es. 8080), aggiungi `http://10.0.1.50:8080`.

#### 3. Impostare le variabili d'ambiente

**`.env` (root):**
```env
GOOGLE_CLIENT_ID=123456789-abc123.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=                # non usato, puo' restare vuoto
```

**`frontend/.env`:**
```env
VITE_GOOGLE_CLIENT_ID=123456789-abc123.apps.googleusercontent.com
```

> Il `GOOGLE_CLIENT_ID` deve essere **identico** in entrambi i file.

#### 4. Rebuild

```bash
./rebuild.sh all
```

Il rebuild e' necessario perche' `VITE_GOOGLE_CLIENT_ID` e' una variabile Vite incorporata a build time.

#### 5. Verifica

- Apri la pagina di login: dovrebbe apparire il pulsante **"Sign in with Google"** sotto al form classico
- Se `VITE_GOOGLE_CLIENT_ID` e' vuoto, il pulsante **non viene mostrato** (comportamento voluto)

#### Come funziona internamente

```
Browser                    Backend
  |                           |
  |  Google ID token          |
  |  (JWT firmato da Google)  |
  |                           |
  |  POST /api/auth/google    |
  |  { id_token: "..." }     |
  |-------------------------->|
  |                           | google-auth verifica il token
  |                           | usando GOOGLE_CLIENT_ID
  |                           |
  |                           | Se l'utente non esiste:
  |                           |   -> crea User(role=VIEWER, source="google")
  |                           |
  |  { access_token: "..." }  |
  |<--------------------------|
```

#### Limitare il dominio (Google Workspace)

Per consentire il login solo a utenti del tuo dominio Google Workspace, puoi aggiungere un controllo nel backend (`backend/routers/auth.py`) verificando il campo `hd` (hosted domain) del token:

```python
# Dopo verify_oauth2_token:
if idinfo.get("hd") != "tuodominio.com":
    raise HTTPException(403, "Solo utenti @tuodominio.com possono accedere")
```

---

## OpenAI (funzionalita AI)

L'app ha funzionalita AI opzionali (suggerimenti rischi, bozze policy, insight gap analysis). Sono attive solo se viene configurata una API key OpenAI.

### Configurazione

In `.env` (root):

```env
OPENAI_API_KEY=sk-proj-...
OPENAI_MODEL=gpt-4o-mini    # default, puo' essere cambiato
```

Poi: `docker compose restart backend`

Se `OPENAI_API_KEY` non e' impostata, le funzionalita AI restano visibili nell'interfaccia ma restituiscono un messaggio che indica la necessita' di configurazione.

---

## Utenti e ruoli

### Ruoli

| Ruolo          | Permessi |
|----------------|----------|
| **ADMIN**      | Accesso completo, gestione utenti, backup/restore |
| **CONTRIBUTOR**| Lettura e scrittura su tutti i moduli operativi |
| **VIEWER**     | Sola lettura |

### Gestione utenti

Accessibile da **Sidebar > User Management** (solo Admin).

Funzionalita':
- Creazione utenti con ruolo e stato attivo/disattivo
- Modifica ruolo e stato
- Eliminazione utenti
- Cambio password (self-service da `/users/me`)

### Protezioni di sicurezza

- Un admin **non puo'** disattivare, declassare o eliminare il proprio account
- Gli utenti disattivati (`is_active=false`) ricevono `403 Forbidden` al login e su ogni richiesta API
- Gli utenti Google sono creati automaticamente con `source="google"` e non hanno password locale

---

## Moduli funzionali

| Modulo | Pagina | Descrizione |
|--------|--------|-------------|
| **Dashboard** | `/` | KPI, statistiche, stato compliance |
| **Controls** | `/controls` | 93 controlli Annex A ISO 27001 |
| **Risks** | `/risks` | Registro rischi, valutazione, trattamento |
| **Assets** | `/assets` | Asset informativi (HW, SW, dati, persone, servizi) |
| **Statement of Applicability** | `/soa` | SoA con stato per ogni controllo |
| **Gap Analysis** | `/gap-analysis` | Valutazione gap con insight |
| **Audits** | `/audits` | Audit interni + findings |
| **Non-Conformities** | `/non-conformities` | NC con workflow 6 stati |
| **Incidents** | `/incidents` | Gestione incidenti di sicurezza |
| **BCP** | `/bcp` | Scenari Business Continuity |
| **Documents** | `/documents` | Documenti e policy ISMS |
| **Evidence** | `/evidence` | Dashboard evidenze per controllo |
| **Training** | `/training` | Registri formazione |
| **People** | `/people` | Anagrafica persone |
| **Vendors** | `/vendors` | Gestione fornitori |
| **Management Reviews** | `/management-reviews` | Riesami della direzione |
| **Reports** | `/reports` | 11 report PDF esportabili |
| **Compliance Timeline** | `/timeline` | Timeline milestone compliance |
| **Knowledge Base** | `/knowledge-base` | Guida controlli Annex A |
| **Backup** | `/backup` | Export/import completo JSON |
| **CSV Import** | `/csv-import` | Importazione dati da CSV |
| **Settings** | `/settings` | Impostazioni organizzazione |
| **User Management** | `/users` | Gestione utenti (solo Admin) |
| **Policy Drafter** | `/policy-drafter` | Bozze policy AI (richiede OpenAI) |
| **Integrations** | `/integrations` | Stato integrazioni esterne |

---

## API Reference

La documentazione interattiva completa e' disponibile a:

- **Swagger UI:** `http://<host>/docs`
- **ReDoc:** `http://<host>:8000/redoc`

### Endpoint principali

| Metodo | Endpoint | Descrizione |
|--------|----------|-------------|
| `POST` | `/api/token` | Login (OAuth2 password flow, form data) |
| `POST` | `/api/auth/google` | Login Google SSO |
| `GET` | `/api/users/me` | Profilo utente corrente |
| `GET` | `/api/dashboard/stats` | Statistiche dashboard |
| `GET` | `/api/controls` | Lista controlli |
| `GET` | `/api/risks` | Lista rischi |
| `GET` | `/api/assets` | Lista asset |
| `GET` | `/api/reports/executive-summary` | PDF report esecutivo |
| `POST` | `/api/backup/export` | Export completo JSON |
| `POST` | `/api/backup/import` | Import da JSON |

> **Nota sulle trailing slash:** FastAPI redirige con `307` le richieste con trailing slash. Usa URL **senza** trailing slash. Con `curl`, usa `-L` per seguire i redirect.

---

## Comandi utili

### Rebuild

```bash
./rebuild.sh all        # Rebuild completo (backend + frontend)
./rebuild.sh backend    # Solo backend (necessario dopo modifica requirements.txt)
./rebuild.sh frontend   # Solo frontend (necessario dopo modifica .env frontend)
```

### Restart (senza rebuild)

```bash
docker compose restart backend    # Dopo modifiche codice Python
# Il frontend si aggiorna automaticamente (Vite HMR)
```

### Log

```bash
docker compose logs -f backend    # Log backend in tempo reale
docker compose logs -f frontend   # Log frontend
docker compose logs -f postgres   # Log database
docker compose logs -f            # Tutti i servizi
```

### Shell nei container

```bash
docker compose exec backend bash          # Shell nel container backend
docker compose exec backend python        # Python REPL con dipendenze
docker compose exec postgres psql -U postgres grc_db  # Console PostgreSQL
```

### Database

```bash
# Migrazioni Alembic
docker compose exec backend alembic upgrade head     # Applica migrazioni
docker compose exec backend alembic history           # Storico migrazioni
docker compose exec backend alembic current           # Migrazione corrente

# Reset completo database (ATTENZIONE: cancella tutti i dati)
docker compose down -v   # Rimuove volumi (incluso postgres_data)
./rebuild.sh all         # Ricrea tutto da zero
```

---

## Backup e restore

### Export (da interfaccia)

Pagina **Backup** (`/backup`) > **Export**: scarica un file JSON con tutti i dati (22 moduli).

### Export (da API)

```bash
curl -L -H "Authorization: Bearer <token>" \
  http://localhost/api/backup/export > backup.json
```

### Import

Pagina **Backup** (`/backup`) > **Import**: carica un file JSON precedentemente esportato.

> **Nota:** L'import sovrascrive i dati esistenti. Eseguire sempre un export prima di importare.

### Backup database (PostgreSQL)

```bash
# Dump
docker compose exec postgres pg_dump -U postgres grc_db > backup_$(date +%Y%m%d).sql

# Restore
docker compose exec -T postgres psql -U postgres grc_db < backup_20260220.sql
```

---

## Troubleshooting

### Il frontend non si aggiorna dopo modifica `.env`

Le variabili `VITE_*` sono incorporate nel bundle a build time. Serve un rebuild:
```bash
./rebuild.sh frontend
```

### CORS error nel browser

Aggiungere l'URL di accesso alla lista `origins` in `backend/main.py` e riavviare:
```bash
docker compose restart backend
```

### "Account disabled" al login

L'utente ha `is_active=false`. Un admin deve riattivarlo dalla pagina User Management.

### Errore 307 Redirect con curl

Aggiungere `-L` per seguire i redirect:
```bash
curl -L http://localhost/api/controls
```

### Container non partono

```bash
# Verifica stato
docker compose ps

# Verifica log per errori
docker compose logs backend
docker compose logs postgres

# Se il database e' corrotto, reset completo
docker compose down -v
./rebuild.sh all
```

### Volumi Docker occupano troppo spazio

```bash
# Rimuovi volumi orfani
docker volume prune

# Rimuovi tutto (ATTENZIONE: cancella anche i dati)
docker compose down -v
```

---

## Licenza

Questo software e' rilasciato sotto **Licenza Grinta v1.0**.

Il testo completo della licenza si trova nel file [LICENSE](LICENSE).
