# ResumeRank

### Intelligent Resume Ranking System

A DSA-driven, AI-assisted recruitment decision-support application that evaluates resumes against configurable job requirements and generates transparent candidate rankings and shortlists.

## Project information

| Field | Details |
|---|---|
| Developer 1 | Mishkat (BSIT51F25R005) |
| Developer 2 | Habiba Haider (BSIT51F25R007) |
| Degree | BS Information Technology |
| Semester | 3rd |
| University | University of Sargodha |
| Course | Data Structures and Algorithms |
| Industry | Human Resources and Recruitment |
| Year | 2026 |

## Problem statement and objectives

Manual resume screening can be time-consuming and inconsistent. ResumeRank provides a structured way to compare extracted qualifications against explicit job requirements, explain scores, and preserve evaluation results. It supports human judgment rather than replacing it.

## Core features

- Dashboard with recruitment statistics and application health information.
- Manual job configuration and job description document upload.
- PDF and DOCX resume extraction, skill normalization, experience and education extraction, projects, certifications and additional qualifications.
- Configurable weighted evaluation criteria, detailed scoring breakdowns, tie handling and Top-K shortlisting.
- Optional local AI-assisted extraction with deterministic fallback.
- Candidate listing, filtering, details and photographs when available.
- Persistent ranking history and session deletion.
- PDF and CSV report exports, with optional photographs in PDF reports.
- Interactive DSA demonstrations covering hash tables, tries, max heaps, merge sort and complexity.

## Data structures and algorithms

| Concept | Application |
|---|---|
| Hash table | Skill storage and matching |
| Trie | Prefix-based string operations and educational visualization |
| Max heap | Top-K candidate selection |
| Merge sort | Ordered candidate ranking |
| Weighted scoring | Multi-criteria evaluation |

The C++ engine controls deterministic ranking. AI assists information extraction rather than independently determining candidate scores. Detailed implementation and complexity analysis will be documented separately.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Python, FastAPI, Uvicorn |
| Ranking engine | C++ |
| Database | PostgreSQL |
| Optional local AI | Ollama, Qwen3:1.7b |
| Document processing | Python PDF libraries, python-docx |
| PDF reports | ReportLab |
| Testing | pytest, unittest, Vitest, Playwright |
| Version control | Git |

## System architecture

```mermaid
flowchart TD
    A[React frontend] --> B[FastAPI backend]
    B --> C[Document parsers]
    C -. Optional AI .-> D[Ollama]
    C --> B
    B <--> E[C++ ranking engine]
    B <--> F[(PostgreSQL)]
    B --> G[PDF and CSV report services]
    G --> A
```

## Project structure

```text
Intelligent-Resume-Ranking-System/
  backend/       API, parsers, repositories, migrations and tests
  dsa-engine/    C++ ranking engine, data structures and tests
  frontend/      React application and browser/unit tests
  docs/          Project documentation and testing report
  .gitignore
  .gitattributes
  README.md
```

## Application workflow

1. Configure job requirements and evaluation weights.
2. Upload candidate resumes.
3. Extract and normalize candidate information, optionally using local AI.
4. Evaluate candidates using the C++ scoring and ranking engine.
5. Review the ranked list, scoring breakdowns and Top-K shortlist.
6. Retrieve saved ranking sessions and export reports.

## AI integration

The hybrid extraction approach combines deterministic parsing with optional local Ollama inference and fallback handling. AI-assisted information may require human verification. The live synthetic resume test confirmed local inference, schema validation and skill evidence checks, but did not establish complete source validation.

## Testing and verification

| Test area | Recorded result |
|---|---|
| Frontend unit tests | 1,275 passed |
| DSA browser regression | 151 passed |
| Final backend regression | 79 passed |
| Backend integration workflow | 38 checks passed |
| Performance and edge cases | 30 checks passed |
| Manual browser workflow | 14 checks passed |
| Accessibility audit | 22 states, zero detected violations |
| Production build | Passed |
| Python dependency verification | Passed |
| Live local AI inference | Verified |

These suites may overlap and should not be summed as unique tests. See the [Stage 3 Testing Report](docs/STAGE_3_TESTING_REPORT.md) for results and limitations.

## Installation and execution

Requirements: Python, Node.js and npm, PostgreSQL, a compatible C++ compiler, Git and optional Ollama.

Detailed installation, database initialization, compilation and startup instructions will be added during finalization.

Existing local service addresses (when running):

- Frontend: http://localhost:5173
- Backend: http://127.0.0.1:8000
- API documentation: http://127.0.0.1:8000/docs

## Security, privacy and ethical considerations

This release is intended for a controlled, single-user local exhibition. Credentials and generated private data are excluded from version control. Use synthetic resumes for demonstrations. Do not expose this release directly to the internet or use confidential recruitment data without additional safeguards.

Scores reflect configured criteria and available extracted information, not definitive candidate ability. Human reviewers should verify qualifications and consider potential bias. Photographs should not be used as hiring criteria.

## Known limitations

- Recruiter authentication and multi-user isolation are deferred.
- AI extraction can be imperfect and slow on local hardware.
- Uncertain resume information requires human review.
- Accessibility checks are not WCAG certification.
- Concurrent production load testing and fresh installation on another machine remain unverified.
- PostgreSQL network access requires appropriate firewall and access configuration.

## Development status

- Stage 1: Functional development — complete.
- Stage 2: UI/UX polishing — complete.
- Stage 3: Comprehensive testing — complete.
- Stage 4: Finalization and exhibition preparation — in progress.

Future work may include recruiter accounts, secure data isolation, expanded extraction capabilities and production hardening. These are outside the current exhibition scope.

---

**ResumeRank — Structured evaluation. Transparent ranking.**
