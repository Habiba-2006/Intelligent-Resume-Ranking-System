# ResumeRank — DSA implementation

Mishkat (BSIT51F25R005) and Habiba Haider (BSIT51F25R007) | BS IT, University of Sargodha | 2026

## Engine workflow

`dsa-engine/main.cpp` reads a JSON request from standard input, parses job and candidate records, builds a Trie from supplied skills, computes scores, sorts a copy of the candidates using Merge Sort, inserts candidates into a Max Heap, extracts the Top-K, checks that their IDs agree with the sorted prefix, and writes JSON to standard output. Errors are reported to standard error with exit code 1.

## Hash table — HashTable.h

A fixed array of 101 vectors implements separate chaining. Each key is normalized to lowercase ASCII, trimmed, and hashed character by character using `h = (31*h + ch) % 101`, starting at zero. Insertion scans the selected bucket to avoid duplicates; search scans it for an exact match. Punctuation is preserved: C, C++ and C# are distinct. Non-ASCII bytes are discarded.

`Scoring.h::matchPercentage` builds a candidate table and a second table to deduplicate requirements. It skips empty requirements and calculates the percentage of distinct required items found. `main.cpp::analyzeSkills` independently produces matched and missing skill lists. Project and certification matching first extracts the title before `|`.

For a key of length L and bucket occupancy b, hashing and normalization cost O(L), and bucket scanning costs up to O(bL). With short keys and well-distributed small sets, lookup is practically fast; with a fixed 101 buckets, expected occupancy grows with the number of keys. Worst-case lookup is O(mL) for m stored keys. Storage is O(101 + total stored characters + m). Building and querying tables may be quadratic in item count under severe collisions.

## Trie — Trie.h

Each node contains 128 child pointers and an end-of-word flag. Insertion follows normalized ASCII characters and creates missing nodes. Exact search requires the terminal flag; `startsWith` only requires a path. `getSuggestions` traverses the prefix subtree recursively. Copy construction and copy assignment are disabled; the destructor recursively frees nodes.

Insertion and exact/prefix search take O(L) time for a length-L key (fixed alphabet). For V nodes, storage is O(128V), or O(V) with fixed alphabet; the constant memory overhead is substantial. Suggestions additionally scan 128 child slots per visited node and copy accumulated strings, so their cost depends on visited nodes, path lengths and output size. Recursive traversal uses stack space proportional to maximum depth, with additional string copies.

The engine builds its dictionary from job and candidate skills, then calls exact search in `calculateScore`. This demonstrates Trie recognition but does not independently verify that a skill is genuine: the dictionary already includes candidate-supplied skills. Prefix search and suggestions are implemented but not called by the main ranking path.

## Weighted scoring — Scoring.h

| Category | Default weight | Category score |
|---|---:|---|
| Skills | 35 | Distinct exact matches / distinct requirements × 100 |
| Experience | 25 | min(100, candidate years / required years × 100) |
| Projects | 20 | Exact normalized title match percentage |
| Education | 10 | 100 for exact match or recognized sufficient degree level, otherwise 0 |
| Certifications | 5 | Exact normalized title match percentage |
| Additional requirements | 5 | Exact match percentage |

Degree levels: diploma 1, bachelor 2, master 3, doctorate 4; unknown 0. This is a coarse degree-level rule, not verification of subject or accreditation. Unspecified categories retain -1. Only evaluated categories with positive weights contribute. Final score = sum(category score × weight) / sum(active weights); the engine returns zero if active weight is zero. Nonfinite or negative weights and experience are rejected. Backend validation also rejects invalid job configurations.

Example: skills score 75 and experience score 50, with only those categories active, gives (75×35 + 50×25)/60 = 64.5833. This is a weighted average, not a probability of hiring success.

## Merge Sort — MergeSort.h

`mergeSort` recursively splits the range at its midpoint until a range contains at most one candidate. `mergeCandidates` copies each half into temporary vectors and merges them using `comesBefore`: descending score, then ascending candidate ID for exact score ties. Remaining entries are copied back. Full ranking requires Θ(n log n) comparisons/work under constant-size candidate assumptions, O(n) peak auxiliary candidate storage and O(log n) recursion depth. Candidate objects contain strings and vectors, so copying their payload adds time and memory beyond the unit-cost model. Unique IDs provide deterministic ordering; do not claim generic stability for identical comparator keys.

## Max Heap — MaxHeap.h

The heap stores Candidate objects in a vector. Parent index is (i-1)/2, children 2i+1 and 2i+2. Higher score wins; smaller ID breaks exact ties. `insert` appends and heapifies upward. `extractMax` saves the root, replaces it with the last entry, removes the last entry and heapifies downward. `getTopK` repeatedly extracts until K results or exhaustion; it consumes the heap.

With n candidates and k=min(K,n) for nonnegative K, repeated insertion builds the heap in O(n log n) worst-case time (not linear bottom-up heap construction). Extraction costs O(log n) per item, so shortlist generation costs O(k log n) after construction. Heap storage is O(n) candidate records plus O(k) output records; payload copies add costs. The implementation is not a bounded K-element heap.

## Ranking and consistency

Dense displayed ranks increment when adjacent scores differ by more than 0.000001. Exact score ties use ascending ID for ordering. Example: scores 100,100,80,70 yield ranks 1,1,2,3. Near-equal scores may share a displayed rank even though the comparator orders their exact scores. A Top-K cutoff can split a tied group. The engine compares shortlist IDs with the full sorted prefix; this verifies agreement, not independent correctness of scoring.

## Overall complexity

Ranking after scoring takes O(n log n + k log n) time and O(n+k) candidate-record storage under unit-cost assumptions. Total engine cost also includes Trie construction, per-candidate matching, repeated skill analysis for JSON output, JSON parsing/serialization and variable-size payload copies. Document extraction, database queries and AI inference are outside this C++ complexity estimate.

## Demonstration and limitations

The frontend provides educational visualizations of Hash Table, Trie, Max Heap and Merge Sort. These should not be represented as a live trace of every production engine operation. Use synthetic resumes and explain the scoring rules; photographs do not enter scoring. See STAGE_3_TESTING_REPORT.md for observed tests and limitations.

Source basis: Batch 25 snapshot of HashTable.h, Trie.h, Scoring.h, MergeSort.h, MaxHeap.h, main.cpp and test_skills.cpp. Complexity analysis is derived from the observed algorithms, not measured runtime guarantees.
