$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Test-Path backend/.env)) { python -c "import secrets; from pathlib import Path; Path('backend/.env').write_text('DB_USER=postgres\nDB_PASSWORD=CHANGE_ME\nDB_NAME=resume_ranking_db\nJWT_SECRET_KEY='+secrets.token_hex(48)+'\nOTP_SECRET_KEY='+secrets.token_hex(48)+'\nSMTP_EMAIL=\nSMTP_PASSWORD=\n')" }
python -m venv .venv
& .\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
Push-Location backend/donor_extractor
npm.cmd install
Pop-Location
Push-Location frontend
npm.cmd ci
Pop-Location
g++ -std=c++17 -O2 dsa-engine/main.cpp -o dsa-engine/ranking_engine.exe
