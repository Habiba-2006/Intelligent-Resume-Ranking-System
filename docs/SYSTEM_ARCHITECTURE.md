# ResumeRank — System architecture

Mishkat (BSIT51F25R005) and Habiba Haider (BSIT51F25R007) | BS IT, University of Sargodha | 2026

## Scope

A local single-user recruitment decision-support application. React/TypeScript provides the interface, FastAPI orchestrates processing, C++ computes rankings, PostgreSQL persists results, and optional Ollama AI assists extraction. Authentication is deferred; this is not a public multi-user service.

## Component diagram

```mermaid
flowchart TD
    U[Recruiter / exhibition operator] --> F[React and Vite frontend]
    F <-->|HTTP and JSON or multipart| B[FastAPI backend]
    B --> P[Resume and job document extraction]
    P --> H[Deterministic and hybrid parsers]
    H <-->|Optional inference| A[Local Ollama]
    H --> B
    B <-->|JSON stdin and stdout| C[C++ ranking engine]
    B <-->|SQL via psycopg| D[(PostgreSQL)]
    B --> R[PDF and CSV report services]
    R --> F
```

## Responsibilities

| Layer | Responsibility |
|---|---|
| Frontend | Dashboard, job configuration, resume uploads, ranking results, history, candidate browsing, reports and DSA educational visualizations |
| Backend | Request validation, parsing orchestration, engine invocation, persistence, progress and report endpoints |
| Parsers | Extract and normalize skills, experience, education, projects, certifications and additional qualifications |
| C++ engine | Weighted scoring, full ranking, Top-K shortlist and consistency check |
| Database | Jobs, candidates, ranking sessions, results, upload metadata and candidate photographs |
| Optional AI | Local extraction assistance with deterministic fallback; not final ranking |

## Ranking data flow

1. Operator configures a job manually or imports a job description.
2. Frontend submits the job, PDF/DOCX resumes, Top-K and AI preference to the backend.
3. Backend validates and extracts documents; hybrid parsing optionally uses local AI. Uncertain fields are flagged for review.
4. Structured candidate and job records are sent to the C++ engine as JSON.
5. Engine builds a Trie, matches requirements with hash tables, calculates weighted scores, sorts candidates and produces a heap shortlist.
6. Backend persists the ranking session and associated records, then returns ranking data and extraction metadata.
7. Frontend displays scores and breakdowns. Saved sessions can be retrieved and exported as PDF or CSV.

## Core API map

| Method | Endpoint | Purpose |
|---|---|---|
| GET | / | Backend availability |
| GET | /health | Service health |
| GET | /dashboard-stats | Dashboard statistics |
| POST | /upload-resume | Resume extraction |
| POST | /rank-candidates | Rank structured candidates |
| POST | /rank-uploaded-resumes | Upload, parse and rank documents |
| GET | /ranking-history | List saved sessions |
| GET | /ranking-history/{session_id} | Retrieve session details |
| DELETE | /ranking-history/{session_id} | Delete a session |
| GET | /ranking-history/{session_id}/export/pdf | PDF report |
| GET | /ranking-history/{session_id}/export/csv | CSV report |
| GET | /candidates | Candidate listing |
| GET | /candidates/stats | Candidate statistics |

FastAPI interactive API documentation is available at http://127.0.0.1:8000/docs when running. This is a core endpoint map, not a complete OpenAPI specification.

## Database model (logical overview)

```mermaid
erDiagram
    JOBS ||--o{ RANKING_SESSIONS : describes
    RANKING_SESSIONS ||--o{ RANKING_RESULTS : contains
    CANDIDATES ||--o{ RANKING_RESULTS : evaluated_in
```

Uploaded resume records retain upload information. Candidate photo fields reside in candidates. This is a logical overview, not a complete physical schema or initialization script.

Batch 25 migrations establish the following additional schema details:

- 001_create_auth_tables.sql: recruiters, email_verifications, password_resets, auth_sessions and auth_rate_limits.
- 002_add_recruiter_ownership.sql: nullable recruiter_id columns on jobs, candidates, ranking_sessions and ranking_results; indexes and composite ownership constraints.
- 003_add_candidate_photos.sql: JPEG photo bytes, MIME type, dimensions and source; all-null or complete valid metadata, dimensions 1–256 pixels and size 1–262144 bytes. Photographs are display-only.

The authentication foundations do not establish active authentication or tenant isolation. These migrations are incremental, not a complete fresh database setup. A schema-only export and installation verification belong to Phase 4.4.

## Local services and privacy

Frontend: http://localhost:5173; backend: http://127.0.0.1:8000; optional Ollama: loopback port 11434. PostgreSQL was observed listening on port 5432 on all interfaces; actual remote accessibility was not verified. Keep the demo local, protect credentials, use synthetic data and do not publish private database dumps. No photographs are used for ranking.

## Reliability and limitations

Malformed documents, invalid parameters and missing resources were tested. The AI path supports fallback, but one live synthetic test does not establish general accuracy; sourceValidated was false in that test. Human review is necessary. The final selected backend regression passed 79 tests. Refer to STAGE_3_TESTING_REPORT.md for scope and outstanding limitations.

## Source basis

Architecture overview uses the recorded integration tests, verified endpoint inventory and Batch 25 engine and migration snapshot. A full physical database schema and fresh-machine installation have not yet been verified. See DSA_IMPLEMENTATION.md for source-level algorithm analysis.
