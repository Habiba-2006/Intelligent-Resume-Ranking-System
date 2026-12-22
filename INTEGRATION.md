# Integrated ResumeRank
Open this folder in VS Code. Original React pages, FastAPI ranking, C++ engine and PostgreSQL schema retained.

## Windows setup
Run `powershell -ExecutionPolicy Bypass -File setup.ps1` in the root. Requires Python, Node/npm, g++, PostgreSQL. Edit backend/.env with your PostgreSQL password and SMTP credentials; generated JWT/OTP secrets must remain private. If using an existing database, back it up first. For a new database create resume_ranking_db in pgAdmin and restore backend/database_schema.sql using psql (PostgreSQL 18 dump). Existing databases must already have migrations 001–003 applied. Run backend/migrations/004_account_isolation.sql as database administrator in pgAdmin Query Tool. Old records with NULL recruiter_id are intentionally invisible to new accounts; an administrator may assign all related records to their rightful owner in a transaction after verifying ownership.

Start backend from root: `.venv\Scripts\python.exe -m uvicorn backend.main:app --reload`.
Start frontend in another terminal: `cd frontend; npm.cmd run dev`. Open http://127.0.0.1:5173 (use this address, not localhost, for same-site cookies). Register, verify email, sign in. SMTP must be configured for real OTP delivery. Local HTTP only; production needs HTTPS and Secure cookies.

## Scope and limitations
Donor PDF/DOCX reader and Trie exact skill matching integrated with original parser fallback. Registration, verification/resend, login, remember me, logout, password recovery added. Database isolation uses PostgreSQL role and RLS. Original ranking logic remains. Donor admin, public sharing, job CRUD, candidate notification and custom skill management are not ported. Scanned PDFs still need OCR. Full database, SMTP, browser and real resume regression tests have not been run in this environment. Original unauthenticated API tests may need authenticated fixtures. Existing database data and credentials are not included.
