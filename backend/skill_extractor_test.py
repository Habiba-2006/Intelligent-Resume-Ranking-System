from backend.skill_extractor import extract_candidate_skills
from backend.skill_normalizer import normalize_skills


test_cases = [
    {
        "name": "Basic skill list",
        "sections": {
            "skills": "Python, JavaScript, C++, SQL"
        },
        "expected": [
            "Python", "JavaScript", "C++", "SQL"
        ]
    },
    {
        "name": "Unfamiliar skills",
        "sections": {
            "skills": "Svelte, Astro, Supabase, Bun"
        },
        "expected": [
            "Svelte", "Astro", "Supabase", "Bun"
        ]
    },
    {
        "name": "Categorized technical skills",
        "sections": {
            "skills": """
Programming: Python, JavaScript, C++
Databases: PostgreSQL, Redis
Tools: VS Code, Git, Figma
Concepts: Data Structures, Algorithms, REST APIs
Frameworks: FastAPI, React, Svelte
"""
        },
        "expected": [
            "Python", "JavaScript", "C++",
            "PostgreSQL", "Redis", "VS Code",
            "Git", "Figma", "Data Structures",
            "Algorithms", "REST API",
            "FastAPI", "React", "Svelte"
        ]
    },
    {
        "name": "Skill aliases",
        "sections": {
            "skills": "JS, Postgres, ReactJS, CPP, ML"
        },
        "expected": [
            "JavaScript", "PostgreSQL",
            "React", "C++", "Machine Learning"
        ]
    },
    {
        "name": "Duplicate skills",
        "sections": {
            "skills": "Python, python, PYTHON, JS, JavaScript"
        },
        "expected": [
            "Python", "JavaScript"
        ]
    },
    {
        "name": "Negative statements",
        "sections": {
            "skills": """
Python, SQL
No experience with Docker
Not familiar with Kubernetes
Currently learning Rust
"""
        },
        "expected": [
            "Python", "SQL"
        ]
    },
    {
        "name": "Proficiency labels",
        "sections": {
            "skills": """
Python (Advanced)
SQL - Intermediate
Figma (Beginner)
"""
        },
        "expected": [
            "Python", "SQL", "Figma"
        ]
    },
    {
        "name": "Non-IT professional skills",
        "sections": {
            "skills": """
Business Skills: Accounting, Bookkeeping
Marketing Skills: SEO, Market Research
Soft Skills: Leadership, Communication
"""
        },
        "expected": [
            "Accounting", "Bookkeeping",
            "SEO", "Market Research",
            "Leadership", "Communication"
        ]
    },
    {
        "name": "Unfamiliar non-IT skills",
        "sections": {
            "skills": """
Inventory Forecasting
Payroll Reconciliation
Textile Pattern Making
"""
        },
        "expected": [
            "Inventory Forecasting",
            "Payroll Reconciliation",
            "Textile Pattern Making"
        ]
    },
    {
        "name": "Fallback without skills section",
        "sections": {
            "summary": "Developer with experience in Python and SQL",
            "experience": "Developed applications using Django",
            "projects": "Built applications using React"
        },
        "expected": [
            "Python", "SQL", "Django", "React"
        ]
    },
    {
        "name": "Empty resume sections",
        "sections": {},
        "expected": []
    },
    {
        "name": "Multiple list separators",
        "sections": {
            "skills": "Python | SQL; React, Docker • Git"
        },
        "expected": [
            "Python", "SQL", "React", "Docker", "Git"
        ]
    },
    {
        "name": "Contact information rejection",
        "sections": {
            "skills": """
Python
candidate@example.com
https://example.com
"""
        },
        "expected": ["Python"]
    },
    {
        "name": "Category labels are not skills",
        "sections": {
            "skills": """
Networking: Cisco Packet Tracer
Design: Figma
Database Management: PostgreSQL
"""
        },
        "expected": [
            "Cisco Packet Tracer", "Figma", "PostgreSQL"
        ]
    },
    {
        "name": "Mixed positive and negative claims",
        "sections": {
            "skills": "Python, SQL, no experience with Docker"
        },
        "expected": ["Python", "SQL"]
    },
    {
        "name": "Skill followed by punctuation",
        "sections": {
            "summary": "Experienced in Python."
        },
        "expected": ["Python"]
    },
    {
        "name": "Overlapping skill names",
        "sections": {
            "skills": "Deep Learning, Machine Learning"
        },
        "expected": [
            "Deep Learning", "Machine Learning"
        ]
    },
    {
        "name": "Reject ordinary sentences",
        "sections": {
            "skills": """
Python
I am looking for a job
References available upon request
Available to start immediately
"""
        },
        "expected": ["Python"]
    }
]


def normalized_set(skills):
    return {
        skill.casefold()
        for skill in normalize_skills(skills)
    }


passed = 0
failed = 0

print("=" * 65)
print("INDEPENDENT SKILL EXTRACTION TEST")
print("=" * 65)

for index, test in enumerate(test_cases, start=1):

    actual = extract_candidate_skills(
        test["sections"]
    )

    expected_set = normalized_set(
        test["expected"]
    )

    actual_set = normalized_set(actual)

    missing = expected_set - actual_set
    unexpected = actual_set - expected_set

    success = (
        not missing
        and not unexpected
        and len(actual) == len(actual_set)
    )

    print(f"\nTest {index}: {test['name']}")

    if success:
        print("PASS")
        passed += 1

    else:
        print("FAIL")
        failed += 1

        print("Expected:", test["expected"])
        print("Actual:", actual)
        print("Missing:", sorted(missing))
        print("Unexpected:", sorted(unexpected))

    print("-" * 65)


total = len(test_cases)

print("\nFINAL TEST RESULTS")
print("=" * 65)
print(f"Total tests: {total}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")
print(f"Pass rate: {passed / total * 100:.2f}%")
print("=" * 65)

raise SystemExit(1 if failed else 0)