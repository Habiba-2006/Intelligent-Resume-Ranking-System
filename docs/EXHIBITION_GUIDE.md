# ResumeRank — Exhibition and Viva Guide

**Developers:** Mishkat (BSIT51F25R005) and Habiba Haider (BSIT51F25R007)

BS Information Technology, Semester 3 — University of Sargodha

## 1. Before the exhibition

- Use synthetic resumes only. Keep the laptop connected to power.
- Follow `INSTALLATION_GUIDE.md` to start PostgreSQL, the FastAPI backend and the React frontend. Open http://localhost:5173 and check http://127.0.0.1:8000/health.
- Confirm that the ranking engine executable exists. Keep two synthetic PDF/DOCX resumes ready, and a saved demonstration ranking as a fallback.
- Check the optional Ollama model with `ollama list`. The tested model was `qwen3:1.7b`. AI is optional; do not make the main demonstration depend on inference.
- Close unnecessary applications. Keep the source code and DSA documentation open in VS Code.

## 2. Suggested 8–10 minute presentation

| Time | Presenter (suggested) | Demonstration |
|---|---|---|
| 0–1 min | Mishkat | Problem, objectives and dashboard |
| 1–3 min | Mishkat | Configure job, upload synthetic resumes, rank |
| 3–5 min | Habiba | Explain score breakdown, full ranking and shortlist |
| 5–7 min | Habiba | Demonstrate four DSA visualizations and complexity |
| 7–9 min | Both | Saved rankings, candidates, PDF/CSV reports and optional AI |
| 9–10 min | Both | Limitations and questions |

This division is a suggestion, not a record of individual development contributions. Both developers should understand the entire system.

## 3. Opening script

ResumeRank is an intelligent resume ranking system for recruitment decision support. It extracts information from resumes, evaluates candidates against configurable job requirements and produces explainable rankings. The C++ ranking engine implements hashing, Trie, merge sort and max heap. The React interface, FastAPI backend and PostgreSQL database connect these algorithms to a usable application. Optional local AI assists document extraction; the final ranking is calculated by deterministic scoring rules.

## 4. Live demonstration

1. Open Dashboard and explain the displayed statistics.
2. Open Rank Resumes. Configure a Python Developer job requiring Python, SQL, FastAPI and PostgreSQL. Use skills-only evaluation for this controlled example; give skills a positive weight and leave other requirements empty.
3. Upload two synthetic resumes: Candidate A lists all four skills; Candidate B lists Python, HTML and CSS. Set Top-K to 1 and disable AI for the first run.
4. Rank candidates. If extraction produces the intended skill lists, A scores 100 and B scores 25. Explain the matched and missing skills. Show the full ranking and the one-candidate shortlist.
5. Explain that unused categories do not dilute the score. Show the configurable weights and category breakdown. Do not claim the score is a probability of job success.
6. Open the DSA visualizations. Show a hash collision, exact Trie search versus prefix search, merge sort splitting and merging, and max heap insertion and extraction. These educational traces illustrate the algorithms; do not claim they are a live trace of every backend request.
7. Open Ranking History and select the saved session. Open Candidates and demonstrate search or filtering. Export and open PDF and CSV reports.
8. If time permits, demonstrate AI-assisted extraction with one synthetic resume or job description. Explain fallback and review warnings. Do not wait indefinitely for inference.

## 5. DSA explanations

- **Hash table:** `HashTable.h` uses 101 buckets, polynomial hashing (multiplier 31), separate chaining and duplicate prevention. It supports exact normalized matching of skills and other requirements. A lookup costs O(L + bL) in the worst case for key length L and bucket occupancy b; constant time is not guaranteed.
- **Trie:** `Trie.h` uses 128 ASCII child pointers per node, an end-of-word marker and case normalization while preserving ASCII punctuation. Exact search and insertion take O(L) for fixed alphabet size. Prefix suggestions traverse the matching subtree and also incur output/string-copy costs. The ranking engine builds its dictionary from supplied skills, so recognition is not independent verification of qualifications.
- **Merge sort:** `MergeSort.h` recursively divides and merges candidate records, sorting descending by score and ascending by ID on exact score ties. O(n log n) comparisons and O(n) auxiliary candidate slots, plus O(log n) recursion depth.
- **Max heap:** `MaxHeap.h` stores candidates in a vector. Insertion restores order upward; extraction replaces the root with the last element and restores order downward. Repeated insertion builds the heap in O(n log n) worst-case time; extracting k candidates costs O(k log n). Vector growth and candidate copying add costs. The shortlist is compared with the corresponding full-ranking prefix.

## 6. Scoring example

Default weights: skills 35, experience 25, projects 20, education 10, certifications 5, additional requirements 5.

Final score = sum(category score × positive applicable weight) / sum(positive applicable weights).

For a skills-only job requiring four unique skills, matching three yields 75%. If experience is also required and the candidate meets half the experience requirement, the experience category scores 50%. With default weights for these two active categories, the final score is (75 × 35 + 50 × 25) / 60 = 64.5833. Other categories are excluded when not applicable.

Dense ranking example: scores 100, 100, 80, 70 produce ranks 1, 1, 2, 3. The engine uses a small score tolerance when assigning displayed ranks; exact score ties are ordered by ID. A fixed Top-K may cut through a tied group.

## 7. Viva questions and answers

**Why hashing?** To avoid repeatedly scanning all candidate skills for each requirement; collisions are handled by separate chaining.

**Why use both Trie and hashing?** Trie supports character-by-character recognition and prefix operations; hashing supports exact membership checks and duplicate prevention. The current supplied-skill dictionary is not a trusted external taxonomy.

**Why merge sort?** Predictable O(n log n) comparison complexity and a complete ordered candidate list.

**Why a heap if candidates are already sorted?** It demonstrates an independent priority-based shortlist algorithm and enables a consistency check. Running both does not make the combined pipeline asymptotically faster than sorting alone.

**Is AI responsible for final ranking?** No. AI assists extraction; the C++ weighted scoring rules determine ranking from extracted inputs.

**What happens when AI fails?** The hybrid parser can fall back to rule-based extraction. Review the extraction warnings and metadata.

**What if two candidates have the same score?** They receive the same dense rank; exact score ties are ordered by candidate ID for deterministic output.

**Why PostgreSQL?** To persist job requirements, candidate information, ranking sessions and results using relational structures and constraints.

**Are photographs used for scoring?** No. They are display-only.

**Is this ready for public recruitment?** No. This is a controlled local demonstration. Authentication and multi-user isolation are deferred. Extraction can be imperfect, exact matching misses synonyms, and scores require human review.

## 8. Troubleshooting and fallback

- Backend unavailable: check the backend terminal, database connection and engine path; follow the installation guide.
- Frontend unavailable: check the Vite terminal and local URL.
- AI slow or unavailable: disable AI and use rule-based extraction.
- Resume parsing differs from the expected example: inspect the extracted fields and explain the actual results; do not fabricate a score.
- Live ranking fails: show a previously saved synthetic ranking, report and DSA visualization, clearly identifying them as saved results.
- Avoid deleting existing ranking sessions during the exhibition. If demonstrating deletion, use a newly created disposable synthetic session only.

## 9. Evidence and limitations

See `STAGE_3_TESTING_REPORT.md` for verified testing results, `DSA_IMPLEMENTATION.md` for source-level details, and `SYSTEM_ARCHITECTURE.md` for the system design. Database schema restoration was verified on the development machine; full fresh-machine installation has not been verified. Do not claim production security, universal resume parsing accuracy, accessibility certification or independent qualification verification.

## 10. Final rehearsal checklist

- [ ] Both presenters can explain all four DSA structures and the scoring formula.
- [ ] Local servers and database respond.
- [ ] Synthetic resume files are available.
- [ ] Live ranking and saved ranking can be demonstrated.
- [ ] PDF and CSV exports open correctly.
- [ ] AI-independent demonstration is ready.
- [ ] Source code, documentation and backup are accessible.
- [ ] Both presenters have rehearsed the complete sequence.
