# ResumeRank - Stage 3 Testing Report

## 1. Project Information

- Project: Intelligent Resume Ranking System
- Product name: ResumeRank
- Evaluation scope: Local exhibition application
- Testing completion date: 29 November 2026
- Tested source checkpoint: 2503184
- Frontend: React and TypeScript
- Backend: FastAPI and Python
- Database: PostgreSQL
- DSA engine: C++
- Local AI: Ollama with Qwen3:1.7b

## 2. Testing Objectives

- Verify resume and job description parsing.
- Verify ranking accuracy and DSA consistency.
- Verify database persistence and retrieval.
- Verify frontend functionality and accessibility.
- Verify PDF and CSV report generation.
- Verify AI processing and fallback behaviour.
- Verify invalid input and file handling.
- Verify local application performance.

## 3. Recorded Test Results

| Test Area | Recorded Result |
|---|---|
| C++ compilation | 4/4 targets compiled |
| Frontend unit tests | 1275 passed |
| DSA browser regression | 151 passed |
| Design consistency | 45 passed |
| Processing fallback | 24 passed |
| Keyboard accessibility | 15 passed |
| Accessibility audit | 22 states, zero detected violations |
| AI fallback | 43 checks passed |
| AI source validation | 14 checks passed |
| Hybrid job parser | 49 checks passed |
| Categorized skills | 34 checks passed |
| Authentication foundation | 30 tests passed |
| Backend integration workflow | 38 checks passed |
| Tied-ranking browser tests | 10 passed |
| Live AI processing | 7 basic checks passed |
| Manual browser workflow | 14 checks passed |
| Performance and edge cases | 30 checks passed |
| Final backend regression | 79 passed |
| Python syntax verification | 73 files passed |
| Python dependency check | Passed |
| Frontend production build | Passed |
| Git whitespace verification | Passed |

These results represent recorded testing batches.
Overlapping suites and repeated executions are not
summed into a unique-test total.

## 4. Ranking Accuracy Verification

A controlled integration test processed two
synthetic resumes using skills-only scoring.

Required skills:

- Python
- SQL
- FastAPI
- PostgreSQL

Observed results:

| Candidate | Score | Rank |
|---|---:|---:|
| Ayesha Testcandidate | 100 | 1 |
| Ahmed Testcandidate | 25 | 2 |

Heap and sorting outputs were consistent.
Top-K selection returned the highest-ranked candidate.

The test used the actual C++ ranking engine,
FastAPI backend and PostgreSQL database.

## 5. End-to-End Workflow Verification

Verified operations:

- Dashboard statistics
- Job configuration
- PDF and DOCX resume upload
- Resume parsing
- Candidate ranking
- Shortlist generation
- Candidate scoring breakdown
- Database persistence
- Ranking history
- Saved ranking details
- Candidate details
- PDF report generation
- CSV report generation
- Ranking session deletion

Backend integration checks: 38/38 passed.

Manual browser checks: 14/14 passed,
as confirmed by the project developer.

## 6. AI Verification

- Model: Qwen3:1.7b
- Model size: Approximately 1.27 GB
- AI requested: True
- AI used: True
- AI fallback: False
- Schema validated: True
- Source validated: False
- Skill evidence checked: True
- Experience preserved: True
- Education preserved: True
- AI errors: None
- AI inference duration: 27.56 seconds
- Total upload processing: 27.79 seconds

Live local inference was confirmed.
Complete source validation was not established.

The result is based on one synthetic live AI resume
test and is not a general AI accuracy guarantee.

## 7. API Performance

Five sequential in-process requests per endpoint.

| Endpoint | Average (ms) | Maximum (ms) |
|---|---:|---:|
| / | 16.54 | 55.19 |
| /health | 148.65 | 258.31 |
| /dashboard-stats | 108.49 | 194.83 |
| /candidates | 127.72 | 203.85 |
| /candidates/stats | 147.97 | 214.92 |
| /ranking-history | 105.03 | 139.53 |

All 30 measured requests returned HTTP 200.

These measurements are local sequential benchmarks,
not concurrent production load tests.

## 8. Error Handling

Successfully verified:

- Empty ranking requests
- Missing resume uploads
- Missing ranking upload data
- Invalid pagination limits
- Negative pagination offsets
- Invalid session identifiers
- Missing ranking sessions
- Missing candidates
- Missing photographs
- Missing report sessions
- Unsupported file extensions
- Empty PDF files
- Corrupted PDF files
- Corrupted DOCX files
- Oversized resume uploads

Oversized uploads returned HTTP 413.
Missing records returned HTTP 404.
Invalid request parameters returned HTTP 422.

Malformed documents were rejected successfully.

## 9. Bugs Fixed During Testing

- Resume table headers such as Category and Categories
  were incorrectly recognized as candidate skills.
- Updated skill extraction to exclude those headers.
- Added six regression tests for skill table headers.
- Corrected outdated PDF test expectations to match
  current verified extraction behaviour.

Fix checkpoint: 2503184

Final backend regression: 79 passed.

## 10. Database Preservation

Final recorded database counts:

| Table | Records |
|---|---:|
| Jobs | 31 |
| Candidates | 97 |
| Ranking sessions | 31 |
| Ranking results | 97 |
| Uploaded resumes | 97 |
| Recruiters | 0 |

Temporary integration test records were removed.
Original record counts were preserved.

Matching counts do not independently establish
that every existing record is byte-for-byte unchanged.

A PostgreSQL backup was created and its archive
contents verified. Full restoration was not tested.

## 11. Known Limitations and Deferred Features

- Phase 17 authentication is intentionally deferred.
- Recruiter registration and login are not enabled.
- Multi-recruiter data isolation is not implemented.
- Public multi-user deployment is outside current scope.
- PostgreSQL listens on all network interfaces.
  Remote accessibility depends on firewall and
  PostgreSQL access configuration.
- FastAPI, React and Ollama were observed listening
  on loopback addresses.
- Eight non-blocking frontend lint warnings remain.
- Accessibility audit reported 24 incomplete rule
  occurrences requiring additional review.
- Zero detected accessibility violations does not
  constitute WCAG certification.
- AI source validation was false in the live test.
- AI processing may be slow for large resume batches.
- Concurrent production load testing was not performed.
- Fresh installation on another machine remains unverified.
- Some legacy standalone integration scripts were not
  rerun because of hardcoded records or service disruption
  requirements.
- Local Git checkpoints are not off-device backups.

## 12. Final Assessment

The tested core functionality is operational for
the agreed controlled local exhibition scope.

No unresolved failures were reported in the final
selected regression suite.

Stage 3 testing is complete within the agreed scope.

The next stage is finalization, documentation,
installation preparation and exhibition preparation.

This report does not certify production readiness,
complete security, or exhaustive test coverage.
