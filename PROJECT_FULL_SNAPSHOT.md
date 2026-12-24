# CampuShield — Project Full Snapshot

> **Audit Date:** 2026-12-24 (read-only technical audit)
> **Project Root:** `C:\Users\Astr0x\.gemini\antigravity\scratch\campushield`
> **Git Status:** Not a Git repository (no `.git/` directory; history derived from session transcript and file timestamps)
> **Backend Status:** Milestone 1 skeleton only (FastAPI + CORS, 0 routes implemented)
> **Frontend Status:** Built, compiles cleanly (`npm run build`), runs standalone in offline **Sample data** mode with `localStorage` persistence and an interactive 3D Campus Map

---

## 1. Executive Technical Overview

**CampuShield** is a rule-based, context-aware university Security Operations (SIEM/SOAR) prototype designed to reduce alert fatigue and enable non-technical campus staff/security guards to locate, understand, and contain threats without blocking shared campus NAT infrastructure. By design (per the reference spec docs in `C:\Users\Astr0x\Downloads\CampuShield_Antigravity_Prompt.md`), Wazuh acts strictly as the passive sensor (active response disabled), while CampuShield enriches alerts with university zone context (`admin`, `core`, `lab`, `wifi`), Academic Calendar Mode (`Normal` / `Exam`), incident correlation, plain-language remediation tickets, safe-guarded host isolation with 1-click rollback, and a 3D isometric **Campus Map** inside `Assets`. **Current state of the codebase:** the **React + Vite + Three.js frontend** is fully implemented and styled with an OpenCTI-inspired Warm Ivory / Dark Navy / Golden Amber theme and vectorized inline SVG branding, running standalone on seeded demo data (`localStorage` persistence and an in-browser Dev Simulator). The **FastAPI backend** is only at Milestone 1 (config loader + bare `FastAPI` app with CORS middleware); all database, parser, decision engine, incident correlation, and SSH isolation modules are 1-line stub files, and `agent/`, `scripts/`, `backend/tests/`, and `backend/fixtures/` are empty directories.

### Tech Stack

| Component | Technology & Exact Version | Purpose | Where Used |
|---|---|---|---|
| Runtime (Frontend) | Node.js `v24.21.0`, npm `11.19.0` | Frontend toolchain and dev server | `frontend/` |
| UI Framework | React `19.3.1`, `react-dom` `19.3.1` | SPA state, components, hooks | `frontend/src/**` |
| Bundler / Dev Server | Vite `6.4.6`, `@vitejs/plugin-react` `4.7.0` | HMR dev server, code splitting, production build | `frontend/vite.config.js`, `frontend/package.json` |
| Styling | Tailwind CSS `4.3.5`, `@tailwindcss/vite` `4.3.5` + CSS custom properties | Utility classes + 60/30/10 token layer (`tokens.css`) | `frontend/src/tokens.css`, `frontend/src/index.css` |
| 3D Rendering | `three` `0.187.0`, `@react-three/fiber` `9.8.2`, `@react-three/drei` `10.7.9` | Lazy-loaded procedural isometric 3D Campus Map & cutaway | `frontend/src/components/map/CampusScene.jsx` |
| Icons | `lucide-react` `1.92.0` | UI icons (no emojis used) | Shell, UI primitives, pages, drawer |
| Typography | Google Fonts (`Roboto` 400/500/600/700, `IBM Plex Mono` 400/500/600) with system fallback | UI text + monospace IPs/IDs/logs | `frontend/index.html`, `frontend/src/tokens.css` |
| Brand Vectorization *(build-time scratch)* | Python `vtracer`, `resvg-py`, `fontTools` `4.67.0`, `Pillow` `13.0.0`, `numpy` `2.5.4` | One-off logo JPEG vectorization, Roboto 600 outlining, favicon/OG generation | Artifact scratch scripts (`build_brand_kit.py`, `vectorize_logo.py`); outputs in `frontend/public/brand/` |
| Backend Runtime | Python `3.13.14` (`backend/.venv`) | Backend virtual environment | `backend/.venv/` |
| Backend Web Framework | `fastapi` `0.168.0`, `starlette` `1.10.0`, `uvicorn` `0.56.0`, `anyio` `4.16.0` | Planned REST API & SSE server (currently CORS app only) | `backend/app/main.py`, `backend/requirements.txt` |
| Validation / Config | `pydantic` `2.14.4`, `pydantic-core` `2.50.5`, stdlib `dataclasses`/`os`/`pathlib` | Dependency of FastAPI; `.env` loader | `backend/app/config.py` |
| Testing / HTTP *(installed, unused)* | `pytest` `8.4.2`, `httpx` `0.29.0` | Installed for Milestone 2+ tests; no test files exist yet | `backend/requirements.txt` |
| Persistence (Active today) | Browser `localStorage` | Persists demo catalog (`buildings`, `rooms`) and state (`assets`, `events`, `incidents`, `exam`) | `frontend/src/campusStore.js` |
| Persistence (Planned) | Python stdlib `sqlite3` (WAL mode) | Planned DB layer (not yet implemented) | `backend/app/db.py` (stub) |
| External Sensor / Isolation (Planned) | Wazuh `4.14`, Suricata, OpenSSH + `nftables` | External telemetry and containment (not integrated in repo yet) | Referenced in `README.md` and `Downloads/*.md` specs only |

---

## 2. Complete Project Structure & Module Map

```text
campushield/
├── README.md                                  # Project overview, Windows/Linux run commands, light/dark SVG logo header
├── agent/                                     # [EMPTY] Planned Linux host isolation/rollback scripts
├── scripts/                                   # [EMPTY] Planned replay.py and reset.py helper scripts
├── backend/
│   ├── .env.example                           # Example environment variable names and defaults (no secrets)
│   ├── requirements.txt                       # fastapi, uvicorn, pytest, httpx version ranges
│   ├── fixtures/                              # [EMPTY] Planned Wazuh/Suricata sample alert JSON files
│   ├── tests/                                 # [EMPTY] Planned pytest suite
│   └── app/
│       ├── __init__.py                        # Package docstring (1 line)
│       ├── config.py                          # Reads backend/.env + env vars into frozen Settings dataclass
│       ├── main.py                            # FastAPI app + CORSMiddleware only (0 route handlers)
│       ├── db.py                              # [STUB] 1-line placeholder for Milestone 2 SQLite helpers
│       ├── parser.py                          # [STUB] 1-line placeholder for Milestone 2 Wazuh alert parser
│       ├── engine.py                          # [STUB] 1-line placeholder for Milestone 2 decide() engine
│       ├── incidents.py                       # [STUB] 1-line placeholder for Milestone 2 incident correlation
│       └── isolation.py                       # [STUB] 1-line placeholder for Milestone 4/5 SSH isolation
└── frontend/
    ├── index.html                             # SPA entry, Google Fonts, favicon set, manifest, OG tags, theme-color
    ├── package.json                           # Frontend scripts (dev, build, preview) and dependencies
    ├── package-lock.json                      # Locked npm dependency graph
    ├── vite.config.js                         # Vite config with React and Tailwind v4 plugins
    ├── public/brand/                          # Official brand asset kit (14 files)
    │   ├── logo-original.jpeg                 # Original uploaded JPEG (untouched, #F5F1E6 / #112540 / #D1B289)
    │   ├── logo-mark.svg                      # Vector mark, original colors, transparent bg (273 161 478 696)
    │   ├── logo-mark-reversed.svg             # Vector mark for navy (#FAF6EC + #D99B16)
    │   ├── logo-mark-mono.svg                 # Single seamless path using currentColor
    │   ├── logo-full.svg                      # Mark + outlined Roboto 600 "CampuShield" wordmark (light)
    │   ├── logo-full-reversed.svg             # Mark + outlined Roboto 600 "CampuShield" wordmark (navy)
    │   ├── favicon.svg                        # 64px navy badge + simplified tassel-free reversed mark
    │   ├── favicon.ico                        # Multi-size ICO (16/32 tassel-free, 48 full)
    │   ├── apple-touch-icon.png               # 180x180 PNG icon
    │   ├── icon-192.png                       # 192x192 PWA icon
    │   ├── icon-512.png                       # 512x512 PWA icon
    │   ├── icon-512-maskable.png              # 512x512 maskable PWA icon (62% safe area)
    │   ├── og-image.png                       # 1200x630 Open Graph preview on #0F2942
    │   └── site.webmanifest                   # PWA manifest (theme_color, background_color, icon refs)
    └── src/
        ├── main.jsx                           # React 19 StrictMode root mount
        ├── tokens.css                         # Single source of truth for CSS color/font/radius tokens & themes
        ├── index.css                          # Tailwind v4 @theme mapping + base component/rail/topbar/print CSS
        ├── api.js                             # Reads import.meta.env.VITE_API_URL + JSON fetch wrapper call()
        ├── sample.js                          # Zone/criticality maps, BLANK device template, SAMPLE events/incidents
        ├── campusStore.js                     # localStorage persistence, IP/CIDR validator, guard brief, security state, CSV export
        ├── App.jsx                            # Root controller: state, SSE hook, CRUD, Dev Sim, routing/404, toasts
        ├── data/
        │   ├── brandPaths.json                # Vector path coordinates for inline <Logo /> and ticket export (0 hex)
        │   └── campusSeed.json                # 5 districts, 8 buildings, 26 rooms, 46 seeded devices
        ├── utils/
        │   └── ticketExport.js                # Builds/downloads standalone printable HTML incident ticket with inline SVG logo
        ├── components/
        │   ├── Verdict.jsx                    # Thin wrapper around <SeverityPill />
        │   ├── AssetForms.jsx                 # Validated DeviceForm, BuildingForm, RoomForm components
        │   ├── shell/
        │   │   ├── NavRail.jsx                # 64px->220px hover/focus navy rail; conditional mark/full <Logo />
        │   │   ├── TopBar.jsx                 # 56px navy bar: breadcrumb (mobile mark), Ctrl+K button, status, mode, theme, bell, user menu
        │   │   ├── PageHeader.jsx             # Navy page title/subtitle/actions band
        │   │   ├── GlobalSearch.jsx           # Modal search (Ctrl/Cmd+K) across incidents, assets, buildings, pages
        │   │   └── SplashScreen.jsx           # Centered reversed full <Logo /> loading/splash view
        │   ├── ui/
        │   │   ├── Logo.jsx                   # Single inline SVG logo component (mark|full, auto|light|dark|mono)
        │   │   ├── SeverityPill.jsx           # Dot + lucide icon + word pill (distinguishes status from amber chrome)
        │   │   ├── FilterBar.jsx              # Search + "+ Add filter" (key/op/value chips) + "Clear all" + applyFilterChips()
        │   │   ├── SlideOverDrawer.jsx        # Escape-closable right drawer for forms and asset details
        │   │   ├── ConfirmModal.jsx           # Confirmation dialog (destructive critical red variant)
        │   │   ├── FabButton.jsx              # Fixed bottom-right amber "+" create button
        │   │   ├── ToastStack.jsx             # Auto-dismissing navy toast notifications (bottom-right)
        │   │   ├── EmptyState.jsx             # Faint monochrome <Logo /> mark + title/description/action
        │   │   └── MiniCharts.jsx             # Inline SVG Sparkline, SeverityDonut, ZoneBarChart, TrafficVsThreatsArea, RelationshipMiniGraph
        │   └── map/
        │       ├── CampusMap.jsx              # Map wrapper: WebGL check, HUD, breadcrumbs, zone filters, Dev Sim, ErrorBoundary, Suspense
        │       ├── CampusDrawer.jsx           # Building/floor/room/device drawer with guard brief, isolate/rollback, inline CRUD
        │       └── CampusScene.jsx            # Lazy-loaded Three.js diorama: buildings, cutaway, traffic, rings, beacons, arcs, domes
        └── pages/
            ├── Overview.jsx                   # Dashboard: KPI sparklines, severity donut, zone bars, area chart, suppressed card, live feed
            ├── Triage.jsx                     # Alert queue + Decision trace panel + isolate confirm modal
            ├── Incidents.jsx                  # Split-pane incidents, 4 detail tabs, relationship graph, print/export ticket, block IP check
            ├── Assets.jsx                     # Table|Map toggle, Devices/Buildings/Rooms CRUD, JSON/CSV import/export, bulk bar, detail drawer
            ├── Safeguards.jsx                 # Allowlist/unmanaged table, block-IP safety check, + add allowlist drawer
            ├── Telemetry.jsx                  # Dark Navy monospace log stream, pause/resume, grep/filter, JSON export, expandable JSON
            ├── Settings.jsx                   # Brand card + splash preview, theme switch, academic mode, API status, seed reset
            └── NotFound.jsx                   # 404 fallback view with faint monochrome <Logo /> mark
```

*External reference documents outside the repo (`C:\Users\Astr0x\Downloads\`):* `CampuShield.jsx`, `CampuShield_Antigravity_Prompt.md`, `CampuShield_Wazuh_and_Attack_Guide.md`, `graduation_project_overview.md`.
*Session artifacts (`C:\Users\Astr0x\.gemini\antigravity\brain\85cb1d0d-2190-44f5-966b-821c0f993047\`):* `campus_map_plan.md`, `opencti_redesign_plan.md`, plus scratch verification/build scripts (`verify_campus.mjs`, `vectorize_logo.py`, `build_brand_kit.py`).

### End-to-End Architecture & Data Flow

```mermaid
flowchart LR
  subgraph Planned["Planned / External (Not Implemented in Repo)"]
    W["Wazuh 4.14 + Suricata"] -->|"POST /events/wazuh (planned)"| BE["FastAPI Backend (backend/app/main.py: stub only)"]
    BE -->|"sqlite3 WAL (stub)"| DB["SQLite (db.py stub)"]
    BE -->|"SSH + nftables (stub)"| HOST["Target Host (agent/ empty)"]
  end

  subgraph LiveToday["Active Prototype Today (Frontend Standalone)"]
    SEED["campusSeed.json + sample.js"] --> STORE["campusStore.js"]
    LS["Browser localStorage"] <--> STORE
    SIM["Dev Sim (CampusMap.jsx)"] --> APP["App.jsx State & Actions"]
    STORE <--> APP
    APP --> UI["Pages: Overview, Triage, Incidents, Assets, Safeguards, Telemetry, Settings"]
    UI -->|"Table | Map"| MAP["CampusMap.jsx + CampusDrawer.jsx"]
    MAP -->|"React.lazy"| SCENE["CampusScene.jsx (Three.js WebGL)"]
    UI --> EXP["ticketExport.js + CSV/JSON Exports"]
  end

  BE -.->|"VITE_API_URL set: REST + SSE /stream (returns 404 until Milestone 2+)"| APP
```

---

## 3. Detailed Feature & Component Breakdown

### 3.1 Backend Config & Entrypoint
- **Purpose & Entry Point:** `backend/app/config.py` (`load_settings()`, `settings`) and `backend/app/main.py` (`app`).
- **Inputs / Outputs / Data Schema:** Reads `backend/.env` (if present; currently only `.env.example` exists) without overriding OS env vars. Configures `CORSMiddleware` with `allow_origins=settings.cors_origins`, `allow_credentials=False`, `allow_methods=["*"]`, `allow_headers=["*"]`. Exposes only FastAPI's built-in `/openapi.json`, `/docs`, `/redoc`.
- **Dependencies & Integrations:** `fastapi` `0.168.0`, `uvicorn` `0.56.0`, stdlib `dataclasses`, `os`, `pathlib`.
- **Current Status:** `PARTIAL` (config loader and CORS shell work; verified earlier on port `8001` returning HTTP `200` on `/openapi.json`).
- **Known Limitations / Bugs / Hardcoded Values:**
  - Port `8000` is occupied on this host by Windows service `Splunkd` (`splunkd`, PID `4976` during this audit; was PID `4744` on 2026-12-14).
  - Hardcoded defaults in `config.py`: `ADMIN_IPS=127.0.0.1,192.168.50.10`, `WAZUH_IP=192.168.50.20`, `SSH_USER=campushield`, `SSH_KEY=./campushield_key`, `ISOLATION_MODE=dry-run`, `CORRELATION_SECONDS=300`, `SSH_BRUTE_RULE_IDS=5712,5763`, `CORS_ORIGINS=http://localhost:5173,http://192.168.50.10:5173`.
  - `_load_dotenv()` splits on `#` unconditionally (`value.split("#", 1)[0]`), which would truncate any env value containing `#`.

### 3.2 Backend Core Modules (`db.py`, `parser.py`, `engine.py`, `incidents.py`, `isolation.py`)
- **Purpose & Entry Point:** `backend/app/{db,parser,engine,incidents,isolation}.py` — planned SQLite WAL layer, Wazuh JSON parser, `decide()` rule engine, incident correlation, and SSH/dry-run host isolation.
- **Inputs / Outputs / Data Schema:** None implemented.
- **Dependencies & Integrations:** None.
- **Current Status:** `STUB / MOCK` (each file is a single 1-line docstring placeholder; `agent/`, `scripts/`, `backend/tests/`, `backend/fixtures/` are all empty).
- **Known Limitations:** Zero API endpoints from the contract (`/events/wazuh`, `/events`, `/stream`, `/incidents`, `/incidents/{id}/isolate`, `/incidents/{id}/rollback`, `/assets`, `/mode`, `/block`, `/reset`) exist yet. Connecting the frontend with `VITE_API_URL` fails with HTTP `404`.

### 3.3 Frontend API Layer & State Controller
- **Purpose & Entry Point:** `frontend/src/api.js` (`API`, `call()`), `frontend/src/App.jsx` (`App()`), `frontend/src/campusStore.js`, `frontend/src/sample.js`.
- **Inputs / Outputs / Data Schema:**
  - `API = import.meta.env.VITE_API_URL || ""`. Empty string activates standalone sample mode backed by `localStorage` keys `campushield.campus.v1` (districts, buildings, rooms) and `campushield.state.v1` (exam, events, incidents, assets).
  - Event shape: `{ id, time, src_ip, dst_ip, src_zone, dst_zone, verdict, reason, incident_id, exam, replayed?, wazuh: { rule_id, level, description } }`.
  - Incident shape: `{ id, title, severity, status, src_ip, dst_ip, what, impact, action, events[], ruleset?, audit: [{ time, action }] }`.
  - Extended Asset shape (`normalizeDevice`): `{ id, hostname, label, type, ip, mac, os, wazuh_agent_id, building, floor, room, owner, phone, criticality, zone, status, last_seen, physical_hint, guard_instructions, protected, isolatable, notes, photo_url }`.
  - `simulate(scenario)` supports 4 client-side demo scenarios: `usb_presidency`, `lab_scan`, `wifi_server`, `clear_active`.
  - Routing: state-based (`view`), plus `isRootPath()` checks `window.location.pathname` (`/` or `/index.html`) and renders `NotFound.jsx` otherwise. Updates `document.title` as `"<Page> · CampuShield"` (or `"404 · CampuShield"`).
- **Dependencies & Integrations:** React hooks, `localStorage`, browser `EventSource` (when `API` is set), `campusSeed.json`.
- **Current Status:** `WORKING` in standalone sample/demo mode; `PARTIAL` for live backend mode (code calls planned endpoints and `EventSource(API + "/stream")`, untested because backend routes do not exist).
- **Known Limitations / Bugs / Hardcoded Values:**
  - `sample.js:1` imports `campusSeed.json` without `with { type: "json" }`, unlike `campusStore.js:1`, `Logo.jsx:1`, `ticketExport.js:1` (fine in Vite, inconsistent in raw Node ESM).
  - `enrichAssetsWithSeed()` (`campusStore.js:100-107`) only merges physical campus metadata from the static seed by IP; custom buildings/rooms (`saveBuilding`, `saveRoom`) only write to `localStorage` and never call the backend.
  - Editing an existing device's IP in `App.jsx:save()` filters by `x.ip !== dev.ip`, so changing an IP creates a duplicate entry instead of replacing the old one.
  - `dark` theme state in `App.jsx:39` is not persisted to `localStorage` (resets to light on refresh).
  - `simulate()` runs purely in frontend React state and never calls `/events/wazuh`.
  - `App.jsx` sample `block()` returns `"Sample mode: <ip> would be blocked."` (or `Refused: ...` for protected IPs), differing from the planned backend `501` message.
  - Hardcoded demo IPs in `App.jsx:352` (`192.168.50.31`, `10.10.10.24`, `10.10.50.42`, `10.10.20.12`, `10.10.30.14`) and `sample.js` (`192.168.50.30/31/40/45/77`).
  - `SAMPLE` events use hardcoded timestamps starting `2026-12-13T10:00:00` through `10:16:00`.

### 3.4 Design System, Tokens & Shell Chrome
- **Purpose & Entry Point:** `frontend/src/tokens.css`, `frontend/src/index.css`, `NavRail.jsx`, `TopBar.jsx`, `PageHeader.jsx`, `GlobalSearch.jsx`, `SplashScreen.jsx`.
- **Inputs / Outputs / Data Schema:**
  - Strict 60/30/10 palette in `tokens.css`: Warm Ivory `#FAF6EC`, Dark Navy `#0F2942`, Golden Amber `#D99B16` (chrome only; text on amber fill is `#0F2942`; amber text only on navy surfaces).
  - Preserved severity/alert tokens unchanged: light (`#B42318`, `#8A5300`, `#067647`, `#5B626C`) and dark (`#F97066`, `#F2B441`, `#5FD39A`, `#9BA3AE`).
  - Surface-aware `--logo-primary`, `--logo-secondary`, `--logo-wordmark` switch automatically inside `.cs.dk`, `.cs-rail`, `.cs-topbar`, `.cs-page-header`, `.p-navy`, `.cs-terminal`.
  - `NavRail`: `64px` collapsed (centered mark, labels omitted) → `220px` expanded on hover/focus (full logo + labels + open incident count badge), `56px` header aligned with `TopBar`.
  - `TopBar`: `56px` height, breadcrumb path (mobile-only brand mark `<768px`), `Ctrl/Cmd+K` global search trigger, live-connection dot, Academic Mode button (`Normal`/`Exam`), light/dark toggle, notification bell dropdown, Admin user menu.
- **Dependencies & Integrations:** `lucide-react`, `Logo.jsx`, `SeverityPill.jsx`, Tailwind CSS v4 `@theme inline`.
- **Current Status:** `WORKING` (zero hard-coded hex values outside `tokens.css` and untouched `CampusScene.jsx`; build verified).
- **Known Limitations / Bugs:**
  - Below `768px` (`@media (max-width: 767px)` in `index.css:388`), `.cs-rail` is hidden with `display: none` and there is **no mobile navigation drawer/menu**, so phone users cannot switch pages except via `Ctrl+K` or topbar dropdown links (`Settings`, `Safeguards`).
  - Google Fonts (`Roboto`, `IBM Plex Mono`) in `index.html` require internet; offline environments fall back to system fonts (wordmark SVGs are outlined so logo rendering is unaffected).
  - Admin user menu is static UI only (no authentication/RBAC, per out-of-scope spec).

### 3.5 Official Brand Kit & `<Logo />` Component
- **Purpose & Entry Point:** `frontend/public/brand/*` (14 files), `frontend/src/data/brandPaths.json`, `frontend/src/components/ui/Logo.jsx`.
- **Inputs / Outputs / Data Schema:**
  - Props: `variant` (`"mark" | "full"`), `theme` (`"auto" | "light" | "dark" | "mono"`), `size` (min `20px` enforced in both width and height proportionally), `decorative`, `className`, `style`.
  - Enforces clear space padding = `25%` of rendered mark width. Uses inline `<svg>` only (zero `<img>` logo tags in `src/`).
  - Sampled original JPEG colors: background `#F5F1E6`, navy `#112540`, gold/tan `#D1B289` (`brand-mark-navy` / `brand-mark-gold` in `tokens.css`).
  - `brandPaths.json`: `2` navy paths, `2` gold paths (tucked under navy to prevent seam), `2` seamless mono paths, `11` outlined Roboto 600 wordmark glyph paths.
  - `index.html` links `favicon.svg`, `favicon.ico` (16/32 simplified tassel-free, 48 full), `apple-touch-icon.png`, `site.webmanifest`, `theme-color`, and `og-image.png`.
- **Dependencies & Integrations:** `brandPaths.json`, CSS variables from `tokens.css`.
- **Current Status:** `WORKING` (all 14 files served HTTP `200`; `0` occurrences of `"CampusGuard"` anywhere in repo; `Logo` layout duplicate/clipping bug fixed).
- **Known Limitations:** Visual browser verification of favicon/rail hover inside Chrome was blocked during session because Chrome remote debugging (`DevToolsActivePort`) was unavailable on this machine.

### 3.6 Pages & Shared UI Primitives
| Module | Entry Point | Status | Key Features / Notes / Limitations |
|---|---|---|---|
| **Overview Dashboard** | `src/pages/Overview.jsx` + `ui/MiniCharts.jsx` | `PARTIAL` (mocked chart series) | Navy KPI strip with sparklines, severity donut, zone bar chart, Traffic vs Threats area chart, Suppressed Lab Noise card, live incident feed. **Caveat:** KPI sparkline arrays (`alertSpark`, `incSpark`, `supSpark`, `isoSpark`) use hardcoded baseline numbers with only tail values live; `TrafficVsThreatsArea` buckets events by sorted array index (`T-25m`..`T-0m`), not actual timestamps. |
| **Triage Queue** | `src/pages/Triage.jsx` | `WORKING` | Filterable (`FilterBar` chips), sortable table, checkboxes, Decision trace panel, `ConfirmModal` for `Isolate Host`, `1-Click Rollback`, `Replayed` chip support. **Caveat:** Bulk selection bar only has `Clear selection` (no bulk action). |
| **Actionable Incidents** | `src/pages/Incidents.jsx` + `utils/ticketExport.js` | `WORKING` | Split-pane list + detail view with 4 tabs (`Overview`, `Timeline`, `Related events`, `Containment and audit trail`), `RelationshipMiniGraph`, amber `Isolate Host` + confirm modal, outlined `1-Click Rollback`, `Show on map`, `/block` IP check, `nftables` snapshot `<pre>`, `Export ticket` (self-contained HTML with inline SVG logo), `Print` header. **Caveat:** Bulk rollback skips `ConfirmModal`. |
| **Assets (Table view)** | `src/pages/Assets.jsx` + `components/AssetForms.jsx` | `WORKING` | `Table \| Map` toggle, `Devices \| Buildings \| Rooms` tabs, `FilterBar` + sortable columns + checkboxes + bulk CSV export/delete on `Devices`, Asset Detail `SlideOverDrawer` (3 tabs), floating `+` `FabButton` CRUD drawer, JSON/CSV export, JSON import, `Restore seed`. **Caveat:** `Buildings` & `Rooms` tabs lack search/filter bars; bulk delete skips `ConfirmModal`. |
| **Safeguards** | `src/pages/Safeguards.jsx` | `WORKING` | Block-IP safety check form, filtered table of `protected` (allowlisted) & `!isolatable` (unmanaged) assets, `+` drawer to add allowlisted entry (forces `protected: true, isolatable: false`), delete with `ConfirmModal`. |
| **Live Raw Telemetry** | `src/pages/Telemetry.jsx` | `WORKING` | Dark Navy monospace terminal panel, grep/filter chips, `Pause display`/`Resume stream` snapshot, JSON export, click-to-expand raw event JSON. **Note:** Shows normalized frontend event objects; no real Wazuh `raw` payload until backend exists. |
| **Settings** | `src/pages/Settings.jsx` | `WORKING` | Official `<Logo />` card + `Preview Splash Screen`, light/dark toggle, Academic Mode toggle, API/SSE status readout, `Restore seed dataset` with `ConfirmModal`. |
| **404 NotFound** | `src/pages/NotFound.jsx` | `WORKING` | Faint monochrome `<Logo />` mark + 404 code + path display + `Return to Overview` button. |
| **Shared UI Primitives** | `src/components/ui/*` | `WORKING` | `SeverityPill` (dot + icon + word), `FilterBar` (`+ Add filter` key/op/value chips + `Clear all`), `SlideOverDrawer`, `ConfirmModal`, `FabButton`, `ToastStack`, `EmptyState`. |

### 3.7 3D Campus Map (`CampusMap`, `CampusDrawer`, `CampusScene`)
- **Purpose & Entry Point:** `frontend/src/components/map/CampusMap.jsx`, `CampusDrawer.jsx`, `CampusScene.jsx` (lazy-loaded via `React.lazy`).
- **Inputs / Outputs / Data Schema:**
  - Data driven by `campusSeed.json` (`5` districts, `8` buildings, `26` rooms, `46` devices: Presidency 6, ITC 8, FCI 6, Engineering 5, Science 5, Commerce 5, Library 6, Main Gate 5).
  - Security states computed by `getBuildingSecurityState()` (`campusStore.js:220-284`): `critical` (pulsing red ring + floor beacon), `medium` (amber ring), `suppressed` (faint grey expanding ripple), cross-zone `Line` arcs with animated dots, and wireframe shield dome when any host in the building is isolated.
  - Procedural Three.js scene (`dpr={[1, 1.5]}`, single shadow `directionalLight`, instanced trees/cars/walkers, `frameloop="never"` when `document.hidden`).
  - Interactions: hover lift + tooltip, building click → orthographic camera fly-in + "poured" cutaway floors/rooms/device markers, breadcrumb navigation (`Campus > Building > Floor > Room > Device`), `Esc` step-back, `Jump to building` dropdown, `Reset view`, bottom zone filter bar, `Dev Sim` toggle (`Ctrl+Shift+D` or button).
  - `CampusDrawer`: guard brief (`WHERE`, `WHAT HAPPENED`, numbered `WHAT TO DO`), `Isolate Host` / `1-Click Rollback`, allowlist reason, audit trail, inline add/edit/delete device forms, optional `photo_url` `<img>`.
- **Dependencies & Integrations:** `three`, `@react-three/fiber`, `@react-three/drei`, `campusStore.js`, `AssetForms.jsx`.
- **Current Status:** `WORKING` in data/logic (`verify_campus.mjs` passed) and production build (`CampusScene` lazy chunk `1,000.93 kB`, `270.14 kB` gzip). **Unverified in live WebGL browser automation** (Chrome remote debugging unavailable).
- **Known Limitations / Bugs / Hardcoded Values:**
  - `CampusScene.jsx` still contains hardcoded legacy hex palette (`#F6F7F8`, `#1F5FBF`, `#121416`, `#7AA7F0`, etc.) because it was intentionally left untouched during the OpenCTI redesign (`LastWriteTime`: `2026-12-15 16:55:48`). Its HTML building label tags use `--a`, which was aliased to `--accent-text` in `tokens.css` so they stay readable.
  - `CampusDrawer.jsx:110` hardcodes `"192.168.50.1"` and `"10.10.0.2"` to choose between `"Protected: shared campus gateway"` and `"Protected: critical university infrastructure"`.
  - `CampusScene.jsx` bundle size (`1,000.93 kB`) triggers Vite's >500 kB chunk warning.
  - `hasWebGLSupport()` falls back cleanly to Table view notice if WebGL is unavailable, and `MapErrorBoundary` catches runtime errors.
  - `Dev Sim` button is visible in the bottom filter bar (also toggled via `Ctrl+Shift+D`), which is helpful for demos but exposed to regular users.

---

## 4. Exact Chronological Timeline of Events & Changes

> **Note:** This directory has **no `.git` repository**, so there are no commit hashes. Timestamps below come directly from the verified session transcript (`2026-12-14` to `2026-12-24`, UTC+2) and filesystem `LastWriteTime` metadata.

| Date / Commit (or Session Step) | Source | Files Touched | What Actually Changed & Why | Status |
|---|---|---|---|---|
| `2026-12-14 05:12` (User turn 1) | `SESSION` | *(read-only)* `Downloads/CampuShield.jsx`, `graduation_project_overview.md` | Explained standalone React component and how to run it via Vite. | Done |
| `2026-12-14 05:18` (User turn 2) | `SESSION` | *(read-only)* `Downloads/CampuShield*` | Listed open specification files in `Downloads/`. | Done |
| `2026-12-14 05:19–05:28` (Milestone 1) | `SESSION` | `backend/{requirements.txt,.env.example,app/*.py}`, `frontend/{package.json,vite.config.js,index.html,src/*}` | Created project directory tree (`agent/`, `scripts/`, `backend/tests/`, `backend/fixtures/` empty). Set up FastAPI + CORS skeleton & venv (`backend/.venv`). Split `CampuShield.jsx` into `api.js`, `sample.js`, `Header.jsx`, `Verdict.jsx`, `Triage.jsx`, `Incidents.jsx`, `Assets.jsx`, `App.jsx` with `VITE_API_URL`, `/events` reload, and `Replayed` label. Verified backend on port `8001` (port `8000` held by Splunk) and frontend on `5173`. | Done |
| `2026-12-14 16:28` | `SESSION` | *(read-only)* | Identified Windows service `Splunkd` listening on port `8000`; provided stop commands. | Done |
| `2026-12-14 16:41` | `SESSION` | *(read-only)* | Summarized planned backend responsibilities per `CampuShield_Antigravity_Prompt.md`. | Done |
| `2026-12-15 16:43–17:00` (Campus Map Phases 1–3) | `SESSION` | `frontend/package.json`, `src/data/campusSeed.json`, `src/campusStore.js`, `src/components/map/{CampusScene,CampusMap,CampusDrawer}.jsx`, `src/components/AssetForms.jsx`, `src/pages/{Assets,Incidents}.jsx`, `src/sample.js`, `src/App.jsx`, artifact `campus_map_plan.md` | Installed `three`, `@react-three/fiber`, `@react-three/drei`, `lucide-react`. Built 5-district/8-building/26-room/46-device seed, procedural 3D diorama with theme lighting, floor cutaway, breadcrumbs, `Esc` nav, `localStorage` CRUD persistence, JSON/CSV import/export, live security overlays & arcs, guard brief, `Show on map`, living traffic, and `Dev Sim`. Fixed `CameraRig` hook placement in `CampusScene.jsx` and JSON import attribute in `campusStore.js`. Verified with `verify_campus.mjs` + `npm run build`. | Done (WebGL visual check blocked: no Chrome debugging port) |
| `2026-12-15 18:16:52` | `UNDATED / UNVERIFIED` | `frontend/src/data/campusSeed.json` | File mtime is ~1h16m after Phase 3 finished (`17:00`), coinciding with server restart notice at `16:16:08Z` (`18:16:08` local). No diff available (no git); `verify_campus.mjs` confirms valid counts (`5/8/26/46`). | Unverified cause |
| `2026-12-16 18:42–18:47` (OpenCTI Redesign) | `SESSION` | `src/tokens.css`, `src/index.css`, `index.html`, `src/sample.js`, `src/components/{Verdict.jsx,AssetForms.jsx}`, `src/components/shell/{NavRail,TopBar,PageHeader,GlobalSearch}.jsx`, `src/components/ui/{SeverityPill,FilterBar,SlideOverDrawer,ConfirmModal,ToastStack,FabButton,MiniCharts}.jsx`, `src/pages/{Overview,Triage,Incidents,Assets,Safeguards,Telemetry,Settings}.jsx`, `src/components/map/CampusMap.jsx`, `src/App.jsx`, artifact `opencti_redesign_plan.md` | Audited hex colors (removed from `sample.js`). Replaced palette with 60/30/10 Warm Ivory `#FAF6EC` / Dark Navy `#0F2942` / Golden Amber `#D99B16` (preserving severity colors; zero amber text on ivory; `CampusScene.jsx` left untouched). Replaced top-only header with expanding left `NavRail` + navy `TopBar`. Added `Overview`, `Safeguards`, `Telemetry`, `Settings` pages, `Ctrl+K` search, `SeverityPill` (dot+icon+word), `FilterBar`, drawers, modals, toasts, and inline SVG charts. Passed hex audit, `verify_campus.mjs`, and `npm run build`. | Done |
| `2026-12-17 00:09–00:36` (Official Brand Kit) | `SESSION` | `frontend/public/brand/*` (14 files), `src/data/brandPaths.json`, `src/components/ui/{Logo,EmptyState}.jsx`, `src/components/shell/SplashScreen.jsx`, `src/pages/NotFound.jsx`, `src/utils/ticketExport.js`, `src/tokens.css`, `src/index.css`, `index.html`, `README.md`, **deleted** `src/components/Header.jsx`, **deleted** temp `public/brand/logo-mark-small.svg`, updated all pages/shell/drawer/map wrapper | Sampled exact JPEG colors (`#F5F1E6`, `#112540`, `#D1B289`). Vectorized via `vtracer` (V3 tucked gold edge + seamless mono path; `IoU navy=0.98557`). Outlined Roboto 600 `"CampuShield"` wordmark via `fontTools`. Generated favicons (tassel-free at 16/32px), app icons, maskable 512, `og-image.png`, `site.webmanifest`. Created single inline SVG `<Logo />` with surface-aware CSS vars, 20px min size, 25% clear space. Wired `EmptyState`, `SplashScreen`, `NotFound`, HTML/print ticket export, `Page · CampuShield` titles, and `README.md`. Passed grep audits (`0` `CampusGuard`, `0` stray hex, `0` logo `<img>`), `npm run build`, and HTTP `200` on all 14 `/brand/*` assets. | Done |
| `2026-12-17 00:42–00:43` (Logo Layout Fix) | `SESSION` | `src/components/ui/Logo.jsx`, `src/components/shell/{NavRail,TopBar}.jsx`, `src/index.css` | Fixed inline `display: inline-flex` overriding CSS hide rules (which caused duplicate shield icons in expanded rail & clipping when collapsed). Added `expanded` state in `NavRail` for conditional `mark`/`full` rendering and hidden labels when collapsed. Removed redundant desktop logo from `TopBar` (kept breadcrumb; mark shown only `<768px`). Locked both `.rail-brand-btn` and `.cs-topbar` to `56px` height. Verified `npm run build` and HTTP `200` on `5174`. | Done |
| `2026-12-24 20:57` (Current Turn) | `SESSION` | `PROJECT_FULL_SNAPSHOT.md` (this report) | Read-only technical audit of repo, deps, ports, and session history. No source code modified. | Done |

---

## 5. Configuration, Setup & Exact Demo Flow

### Environment Variables (Names Only — No Secrets)

**Backend (`backend/.env` — copy from `backend/.env.example`, currently no `.env` exists):**
- `ADMIN_IPS` (default allows localhost + laptop IP for write endpoints)
- `WAZUH_IP` (default sensor source IP for `/events/wazuh`)
- `SSH_USER`
- `SSH_KEY` (path to SSH private key; no key file exists in repo)
- `ISOLATION_MODE` (`dry-run` or `ssh`)
- `CORRELATION_SECONDS`
- `SSH_BRUTE_RULE_IDS`
- `CORS_ORIGINS`
- `CAMPUSHIELD_DB` *(optional override in `config.py`, not in `.env.example`)*
- `CAMPUSHIELD_RAW_ALERTS` *(optional override in `config.py`, not in `.env.example`)*

**Frontend (`frontend/.env` — optional; currently does not exist):**
- `VITE_API_URL` (leave unset for standalone **Sample data** mode; setting it switches off sample data and attempts live REST + SSE calls)

### Prerequisites & Ports
- **Node.js** `v24.21.0` / **npm** `11.19.0` (frontend dev server default port `5173`; earlier runs used `5174` when `5173` was busy)
- **Python** `3.13.14` (backend venv at `backend/.venv`; default port `8000`)
- **Port conflict on this machine:** Windows service `Splunkd` (`splunkd`, PID `4976`) is currently listening on `0.0.0.0:8000`. Stop `Splunkd` (`Stop-Service -Name Splunkd` in elevated PowerShell) to bind CampuShield backend to port `8000`, or pass `--port 8001`.
- **Optional for live browser demo:** WebGL-capable browser (hardware or software WebGL) for `Assets > Map`. Internet access only needed to load Google Fonts (`Roboto` / `IBM Plex Mono`); everything else runs offline.

### Exact Commands to Install, Start, and Verify From Scratch

```powershell
# 1. Frontend (works live today in standalone Sample data mode)
cd C:\Users\Astr0x\.gemini\antigravity\scratch\campushield\frontend
npm install
npm run build
npm run dev -- --host

# 2. Data/logic sanity check (optional, runs existing scratch script)
node C:\Users\Astr0x\.gemini\antigravity\brain\85cb1d0d-2190-44f5-966b-821c0f993047\scratch\verify_campus.mjs

# 3. Backend skeleton (Milestone 1 — only serves /openapi.json and /docs today)
cd C:\Users\Astr0x\.gemini\antigravity\scratch\campushield\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
# Use --port 8001 if Splunkd is occupying port 8000:
.\.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8001
```

### Current End-to-End Demo Scenario (What Works Live Today)
Because the backend modules are stubs, the working demo runs **100% in the frontend** with `VITE_API_URL` unset (**Sample data** badge in top bar):

1. Open the Vite URL (e.g. `http://localhost:5173`). Starts on **Overview** showing KPI sparklines, severity donut, zone bars, Traffic vs Threats area chart, Suppressed Lab Noise counter, and live incident feed.
2. Hover the left **NavRail** to expand `64px → 220px` (verifies single shield mark vs full `"CampuShield"` logo) and press `Ctrl+K` for **GlobalSearch**. Toggle **Dark theme** (sun/moon icon) and **Mode: Normal / Exam**.
3. Open **Assets** → toggle **Map** (lazy-loads 3D scene). Inspect HUD stats, zone filters (`All`, `Presidency`, `Core Servers`, `Labs`, `Wi-Fi`, `Perimeter`), and hover tooltips.
4. Click **University Presidency Building** (`PRES`) to fly in and open the floor cutaway drawer (devices grouped by floor & room). Press `Esc` or use breadcrumbs to step back.
5. Click **Dev Sim** (bottom-right of map filter bar, or `Ctrl+Shift+D`) → **Simulate USB exe on Presidency PC**: Presidency pulses red with floor beacon, incident is created, KPI/bell counts update, toast fires.
6. Go to **Incidents** (or click bell notification) → inspect the 4 tabs (`Overview`, `Timeline`, `Related events`, `Containment and audit trail`), click **Export ticket** (downloads self-contained HTML with inline SVG logo), and click **Show on map** to fly directly to `Finance Desk PC 04` (`10.10.10.24`, 2nd floor).
7. On the guard card (`WHERE` / `WHAT HAPPENED` / `WHAT TO DO`), click **Isolate Host** (shield dome appears, status becomes `Isolated`, audit entry added), then click **1-Click Rollback** (returns to normal).
8. Trigger **Simulate scan from Student Lab** in **Dev Sim** → faint grey suppressed ripple appears on `FCI` with no alarm. Trigger **Simulate Wi-Fi to Server scan** → amber cross-zone arc links `LIB` → `ITC`.
9. Go to **Safeguards** → submit `192.168.50.1` in the Block IP Check → displays refusal message for protected infrastructure.
10. Open **Assets → Table** → click bottom-right **`+`** FAB → add a device → refresh the browser → device persists via `localStorage` (`campushield.campus.v1` / `campushield.state.v1`).

**Manual workaround needed before demo:** Do **not** set `VITE_API_URL` until Backend Milestones 2–5 are implemented, or the UI will display empty arrays and API `404` errors. If resetting between rehearsals, use **Settings → Restore seed dataset** (or **Dev Sim → Clear incidents**).

---

## 6. Honest Gap & Risk Assessment (For Prototype Defense)

### Definitely Ready to Show Live
- Complete **7-page OpenCTI-inspired React UI** (`Overview`, `Triage`, `Incidents`, `Assets`, `Safeguards`, `Telemetry`, `Settings`) + `404` + `SplashScreen`, with light/dark theme toggle and zero hard-coded hex values outside `tokens.css` and `CampusScene.jsx`.
- Official vectorized **CampuShield SVG brand kit** (`14` files in `public/brand/`), inline `<Logo />` component, favicons/manifest/OG tags, printable/exportable HTML incident tickets, and `0` leftover `"CampusGuard"` references.
- **Interactive 3D isometric Campus Map** (`8` buildings, `26` rooms, `46` devices) with procedural geometry, daytime/night lighting, floor cutaway, breadcrumb + `Esc` navigation, guard brief, security overlays/arcs/domes, and WebGL fallback.
- **Standalone CRUD + Persistence** across Devices, Buildings, and Rooms via `localStorage`, JSON/CSV import/export, IP/CIDR validation, and `verify_campus.mjs` passing.

### Fragile, Incomplete, or Likely to Fail in a Live Demo (Ranked by Severity)

1. **CRITICAL — Backend Core Is Unimplemented (`backend/app/{db,parser,engine,incidents,isolation}.py` are 1-line stubs):** Zero REST routes, no SQLite database, no Wazuh alert ingestion, no SSE `/stream`, no `agent/` scripts, no `scripts/replay.py` / `reset.py`, no `fixtures/`, and no `pytest` unit tests. **Defense risk:** Judges asking to see live Wazuh ingestion, real `nftables` SSH isolation, or backend unit tests will see stubs only.
2. **HIGH — Automated Visual Browser Verification Never Ran:** Chrome remote debugging (`DevToolsActivePort`) was unavailable throughout this session, so the 3D WebGL scene, `NavRail` hover/transition at `1024px`/`1440px`, dark-mode contrast, and favicon rendering have **not** been visually verified by the agent in a real browser. Open in Chrome manually before presenting!
3. **HIGH — Port `8000` Conflict (`Splunkd`):** Windows service `Splunkd` occupies `0.0.0.0:8000` on this machine, preventing `uvicorn ... --port 8000` from starting unless stopped first.
4. **MEDIUM — Dashboard Charts & Telemetry Partially Simulated:** `Overview.jsx` KPI sparklines use hardcoded baseline numbers, and `TrafficVsThreatsArea` groups events by sorted array position rather than real time windows. `Telemetry.jsx` shows normalized frontend event objects, not raw Wazuh JSON.
5. **MEDIUM — Editing a Device's IP Duplicates the Row (`App.jsx:save()`):** Updating `ip` in Edit mode appends a new device without removing the old IP key.
6. **MEDIUM — Missing Mobile Navigation (`< 768px`):** `.cs-rail` is hidden below `768px` with no hamburger/drawer replacement to switch pages on narrow screens.
7. **LOW — Minor UX / Hygiene Gaps:**
   - `dark` theme does not persist across page reloads.
   - Destructive bulk delete (`Assets.jsx`) and bulk rollback (`Incidents.jsx`) skip `ConfirmModal`; `Triage.jsx` bulk bar has only `Clear selection`.
   - `Buildings` and `Rooms` tabs in `Assets.jsx` have no search/filter bar.
   - `CampusScene.jsx` uses the old blue/slate 3D palette (intentionally untouched) and produces a `1,000.93 kB` lazy chunk warning.
   - `CampusDrawer.jsx:110` hardcodes `192.168.50.1` / `10.10.0.2` for the gateway allowlist message.
   - `sample.js:1` lacks `with { type: "json" }` (unlike `campusStore.js`, `Logo.jsx`, `ticketExport.js`).
   - `campusSeed.json` has an unexplained mtime of `2026-12-15 18:16:52` (valid data, no git diff to audit).
   - No Git repository initialized (no versioned rollback safety net before demo).

### Uncommitted / WIP Items Needing Cleanup Before Demo
- **Initialize Git** (`git init` + initial commit) before making any more edits so you have a clean rollback point on defense day.
- **No `.env` or secret files exist**, and no stale `Header.jsx` or `logo-mark-small.svg` remain.
- **Clean up scratch/dev visibility:** decide whether to hide the visible `Dev Sim` button behind `Ctrl+Shift+D` only, or label it clearly as a simulator for judges.
- **Stop or re-port `Splunkd`** if demonstrating the backend on port `8000`.
- **Add missing `backend/` Milestone 2–6 files** (if live Wazuh integration is required for the defense) — otherwise frame the defense honestly as a **frontend interactive prototype** backed by the documented architecture.

### Suggested "Out-of-Scope / Future Work" Items to Defer
- **Real backend `buildings`/`rooms` DB tables & device-photo uploads:** Currently `localStorage` + `campusSeed.json` IP-merge (`enrichAssetsWithSeed`). Defer backend schema expansion for 3D coordinates/rooms/photos until core Milestones 2–5 pass.
- **Authentication, login screen, & RBAC roles:** Explicitly out of scope in `CampuShield_Antigravity_Prompt.md`; keep the static `Admin` menu as UI placeholder only.
- **Mobile navigation drawer (`< 768px`):** Desktop-first SOC console; defer full mobile nav unless mobile presentation is required.
- **Time-bucketed backend metrics API for `Overview.jsx` sparklines & `TrafficVsThreatsArea`:** Defer until real telemetry persists in SQLite.
- **3D Scene (`CampusScene.jsx`) palette alignment & chunk optimization:** Works as-is; keep frozen to avoid breaking WebGL right before defense.
- **Network firewall blocking (`POST /block` beyond allowlist refusal):** Planned as `501` refusal in spec; defer pfSense/FortiGate API integration to future work.
