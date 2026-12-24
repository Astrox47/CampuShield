<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./frontend/public/brand/logo-full-reversed.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./frontend/public/brand/logo-full.svg" />
    <img src="./frontend/public/brand/logo-full.svg" alt="CampuShield" height="64" />
  </picture>
</p>

# CampuShield

Context-aware university security operations platform. Wazuh collects telemetry (`86601` Suricata scans and SSH brute-force rules) while CampuShield enriches alerts with campus zone context, Academic Mode (`Normal` / `Exam`), incident correlation, an interactive 3D Campus Map, and safe-guarded host isolation with 1-click rollback.

## Run Frontend

```bash
cd frontend
npm install
npm run dev -- --host
```

Leave `VITE_API_URL` unset to run with seeded demo data (`Sample data`). Set `VITE_API_URL=http://127.0.0.1:8000` in `frontend/.env` to connect to the FastAPI backend.

## Run Backend (Windows / Linux)

**Linux:**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

**Windows PowerShell:**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000
```

## Brand Assets

Vector marks, reversed/monochrome variants, favicons, manifest icons, and Open Graph imagery live in `frontend/public/brand/` and are rendered inline via `<Logo />` (`frontend/src/components/ui/Logo.jsx`).
