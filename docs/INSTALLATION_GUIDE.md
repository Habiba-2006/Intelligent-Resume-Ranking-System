# ResumeRank — Installation and Startup Guide

**Developers:** Mishkat (BSIT51F25R005) and Habiba Haider (BSIT51F25R007)
BS Information Technology, University of Sargodha

## 1. Scope and prerequisites

ResumeRank is a Windows-based, local, single-user academic demonstration. Authentication and public deployment are deferred. Use synthetic resumes only. Keep application services bound to loopback.

The development environment used Python 3.14.6, Node.js 26.13.1, npm 11.20.0, GCC 15.2.0 and PostgreSQL 18. Install these or compatible versions, Git and optionally VS Code. Ensure Python, Node, npm and g++ are available in PowerShell. PostgreSQL command-line tools are normally in `C:\Program Files\PostgreSQL\18\bin`. Dependency installation requires internet access. Compatibility with other versions has not been established.

## 2. Open the project

Extract the source archive into a new directory and open that directory in VS Code. Open PowerShell in the project root (containing backend, frontend and dsa-engine). All commands below start from that root unless stated otherwise.

## 3. Create the database

Start PostgreSQL. In pgAdmin, connect to your local server and create a new empty database named `resume_ranking_db`. If that name already exists, choose a different unused name and use it consistently below. Never restore the schema over an existing working database.

From PowerShell, run the following, replacing the username and database name if necessary. Enter your PostgreSQL password when prompted.

```powershell
& 'C:\Program Files\PostgreSQL\18\bin\psql.exe' -h 127.0.0.1 -p 5432 -U postgres -d resume_ranking_db -X -v ON_ERROR_STOP=1 -f backend/database_schema.sql
```

The schema includes all ten tables, indexes, constraints and sequences, including deferred authentication foundations. Do not run the three historical migrations again after restoring this complete schema. The schema was successfully restored into an isolated PostgreSQL database during Batch 29; all ten tables were empty and the temporary database was removed.

## 4. Configure the backend

```powershell
python -m venv backend/venv
& backend/venv/Scripts/python.exe -m pip install -r backend/requirements.txt
& backend/venv/Scripts/python.exe -m pip check
Copy-Item backend/.env.example backend/.env
```

Only copy the environment template if `.env` does not already exist. Open `backend/.env` in VS Code and set `DB_HOST=127.0.0.1`, `DB_PORT=5432`, `DB_NAME=resume_ranking_db`, `DB_USER=postgres` and `DB_PASSWORD` to your actual local database password. Adjust values for your installation. Never commit or distribute this file. Authentication, email and Google sign-in are not part of the current demo; do not configure external email services for it. If local security modules require secret values at import time, generate separate random local secrets (for example, `python -c "import secrets; print(secrets.token_hex(32))"`) for JWT_SECRET_KEY and OTP_SECRET_KEY. Do not reuse real credentials.

Verify the connection:

```powershell
& backend/venv/Scripts/python.exe -m backend.database
```

## 5. Compile the C++ engine

```powershell
g++ -std=c++17 -O2 dsa-engine/main.cpp -o dsa-engine/ranking_engine.exe
```

The backend expects the executable at that exact path. The JSON header is included under dsa-engine/external. Do not proceed if compilation fails.

## 6. Install frontend dependencies

```powershell
Push-Location frontend
npm ci
npm run build
Pop-Location
```

If PowerShell blocks npm.ps1, use `npm.cmd` instead of changing machine-wide execution policy.

## 7. Start the application

Terminal 1 (project root):

```powershell
& backend/venv/Scripts/python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Terminal 2 (project root):

```powershell
Set-Location frontend
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Keep both terminals open. Open http://127.0.0.1:5173 in your browser. The backend API is at http://127.0.0.1:8000 and its interactive documentation at http://127.0.0.1:8000/docs.

Terminal 3 can be used for checks from the project root:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
Invoke-RestMethod http://127.0.0.1:8000/dashboard-stats
```

## 8. Optional local AI

The core ranking workflow works with AI disabled. To demonstrate AI-assisted extraction, install Ollama, start its local service and run `ollama pull qwen3:1.7b`. Verify with `ollama list`. The tested local service uses port 11434. The backend supports OLLAMA_BASE_URL and OLLAMA_MODEL environment settings; the tested model is qwen3:1.7b. Enable AI in the application only when the service and model are available. The deterministic parser remains available as a fallback. AI extraction is not independent verification of qualifications.

## 9. First-run demonstration

Create a job with Python and SQL as required skills, use a positive skills weight and upload synthetic PDF or DOCX resumes. Disable AI for the first run. Verify full ranking, shortlist, scoring breakdown, saved history and PDF/CSV export. A newly initialized database starts empty. No historical candidate data is required.

## 10. Troubleshooting

- Database connection failure: check PostgreSQL service, database name, username, password and port. Do not reset or delete an existing database.
- Missing table: verify schema restoration completed with ON_ERROR_STOP enabled. Do not reapply migrations to a restored schema.
- Engine unavailable: verify compilation succeeded and ranking_engine.exe is in dsa-engine.
- Frontend cannot reach API: verify backend port 8000 and frontend port 5173; keep the configured local addresses.
- Dependency installation fails: verify the documented tool versions and internet access; do not silently replace pinned dependencies.
- AI unavailable or slow: disable AI and use the deterministic extraction path.
- Port occupied: identify the existing process before stopping anything; other projects may be running.

## 11. Shutdown and privacy

Press Ctrl+C in the frontend and backend terminals. PostgreSQL may remain running for other projects. Do not expose these services publicly. PostgreSQL network access depends on its server configuration and firewall. Keep database backups private; distribute only the schema and source code, not real resumes, credentials or candidate records.

## 12. Verification status

Schema-only restoration passed on the development machine. Existing application workflows and tests are documented in STAGE_3_TESTING_REPORT.md. A full installation from the packaged source on a separate clean computer has not yet been performed. This guide is a reproducible installation procedure, not a claim of independently verified clean-machine compatibility.
