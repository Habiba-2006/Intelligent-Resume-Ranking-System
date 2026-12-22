from backend.hybrid_resume_parser import (
    extract_skill_entries,
    skill_has_source_evidence,
    merge_skills
)


SKILLS_TEXT = """
Languages: Python, JavaScript, SQL, C++
Frameworks and Libraries: React, FastAPI, Node.js
Tools: Git, Docker, PostgreSQL, VS Code
Concepts: Data Structures, Algorithms, REST APIs, Object-Oriented Programming
"""


def run_categorized_skill_tests():

    print("=" * 60)
    print("CATEGORIZED SKILL VALIDATION")
    print("=" * 60)

    extracted = extract_skill_entries(
        SKILLS_TEXT
    )

    print("\nExtracted source skills:")

    for index, skill in enumerate(
        extracted,
        start=1
    ):

        print(f"{index}. {skill}")

    expected_skills = [
        "Python",
        "JavaScript",
        "SQL",
        "C++",
        "React",
        "FastAPI",
        "Node.js",
        "Git",
        "Docker",
        "PostgreSQL",
        "VS Code",
        "Data Structures",
        "Algorithms",
        "REST APIs",
        "Object-Oriented Programming"
    ]

    checks = {}

    print("\n" + "=" * 60)
    print("EXPLICIT SKILL EVIDENCE")
    print("=" * 60)

    for skill in expected_skills:

        checks[f"Evidence for {skill}"] = (
            skill_has_source_evidence(
                skill,
                SKILLS_TEXT
            )
        )

    checks.update({

        "All 15 source skills extracted":
            set(extracted) == set(expected_skills),

        "Database category recognized":
            skill_has_source_evidence(
                "Redis",
                "Databases: Redis, PostgreSQL"
            ),

        "Case-insensitive category recognized":
            skill_has_source_evidence(
                "Python",
                "LANGUAGES: Python, SQL"
            ),

        "Machine Learning preserved":
            skill_has_source_evidence(
                "Machine Learning",
                "Concepts: Machine Learning, NLP"
            ),

        "Deep Learning preserved":
            skill_has_source_evidence(
                "Deep Learning",
                "Concepts: Deep Learning"
            ),

        "Denied skill rejected":
            not skill_has_source_evidence(
                "Kubernetes",
                "No experience: Kubernetes"
            ),

        "Learning-only skill rejected":
            not skill_has_source_evidence(
                "Rust",
                "Currently learning: Rust"
            ),

        "Learning-only categorized skill rejected":
            not skill_has_source_evidence(
                "Rust",
                "Languages: Currently learning Rust"
            ),

        "Multiple denied skills rejected":
            not skill_has_source_evidence(
                "Docker",
                "No experience with Kubernetes, Docker"
            ),

        "Unknown category rejected":
            not skill_has_source_evidence(
                "Python",
                "Unverified claim: Python"
            ),

        "Invented skill rejected":
            not skill_has_source_evidence(
                "TensorFlow",
                SKILLS_TEXT
            ),

        "Partial match rejected":
            not skill_has_source_evidence(
                "Java",
                SKILLS_TEXT
            ),

        "Category name not treated as skill":
            not skill_has_source_evidence(
                "Concepts",
                SKILLS_TEXT
            )
    })

    original_skills = [
        "Python",
        "JavaScript",
        "C++",
        "SQL",
        "React",
        "Node.js",
        "FastAPI",
        "PostgreSQL",
        "Docker",
        "Git"
    ]

    ai_suggestions = [
        "Python",
        "VS Code",
        "Data Structures",
        "Algorithms",
        "REST APIs",
        "Object-Oriented Programming",
        "TensorFlow",
        "AWS"
    ]

    (
        merged,
        added,
        rejected
    ) = merge_skills(
        original_skills,
        ai_suggestions,
        SKILLS_TEXT
    )

    checks.update({

        "All original skills preserved":
            all(
                skill in merged
                for skill in original_skills
            ),

        "Five additional skills accepted":
            len(added) == 5,

        "Data Structures accepted":
            "Data Structures" in added,

        "Unsupported suggestions rejected":
            set(rejected) == {
                "TensorFlow",
                "AWS"
            },

        "Final skill count is 15":
            len(merged) == 15,

        "No duplicate skills":
            len(merged) == len({
                skill.casefold()
                for skill in merged
            })
    })

    print("\n" + "=" * 60)
    print("MERGE RESULTS")
    print("=" * 60)

    print("\nOriginal skills:", original_skills)
    print("\nAdded skills:", added)
    print("\nRejected skills:", rejected)
    print("\nFinal skills:", merged)

    print("\n" + "=" * 60)
    print("VALIDATION RESULTS")
    print("=" * 60)

    for name, passed in checks.items():

        print(
            f"{name}: "
            f"{'PASSED' if passed else 'FAILED'}"
        )

    print(
        f"\nTotal checks passed: "
        f"{sum(checks.values())}/{len(checks)}"
    )

    if all(checks.values()):

        print(
            "\nCategorized skill validation PASSED!"
        )

    else:

        print(
            "\nCategorized skill validation FAILED!"
        )

        raise SystemExit(1)


if __name__ == "__main__":

    run_categorized_skill_tests()