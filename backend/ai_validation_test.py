from backend.hybrid_resume_parser import (
    merge_skills,
    skill_has_source_evidence
)


def run_validation_tests():

    original_skills = [
        "Python",
        "SQL",
        "Git"
    ]

    skills_text = """
    Python, SQL, Git, Redis, Celery.
    No experience with Kubernetes.
    Currently learning Rust.
    """

    ai_suggestions = [
        "Python",
        "python",
        "Redis",
        "redis",
        "Celery",
        "Kubernetes",
        "Rust",
        "TensorFlow",
        "AWS",
        "",
        " "
    ]

    (
        merged_skills,
        added_skills,
        rejected_skills
    ) = merge_skills(
        original_skills,
        ai_suggestions,
        skills_text
    )

    print("=" * 50)
    print("AI SOURCE VALIDATION TEST")
    print("=" * 50)

    print("\nOriginal skills:")
    print(original_skills)

    print("\nAI suggestions:")
    print(ai_suggestions)

    print("\nFinal accepted skills:")
    print(merged_skills)

    print("\nNewly added skills:")
    print(added_skills)

    print("\nRejected AI suggestions:")
    print(rejected_skills)

    checks = {

        "Original skills preserved":
            all(
                skill in merged_skills
                for skill in original_skills
            ),

        "Redis accepted":
            "Redis" in merged_skills,

        "Celery accepted":
            "Celery" in merged_skills,

        "Invented TensorFlow rejected":
            "TensorFlow" not in merged_skills,

        "Invented AWS rejected":
            "AWS" not in merged_skills,

        "Explicitly denied Kubernetes rejected":
            "Kubernetes" not in merged_skills,

        "Learning-only Rust rejected":
            "Rust" not in merged_skills,

        "Duplicate skills removed":
            len(merged_skills) == len({
                skill.casefold()
                for skill in merged_skills
            }),

        "Empty skills ignored":
            all(
                skill.strip()
                for skill in merged_skills
            ),

        "Missing skills section handled":
            not skill_has_source_evidence(
                "Redis",
                ""
            ),

        "Partial skill match rejected":
            not skill_has_source_evidence(
                "Java",
                "JavaScript"
            ),

        "Excessively long skill rejected":
            not skill_has_source_evidence(
                "A" * 101,
                "A" * 101
            ),

        "Unrelated section skill rejected":
            not skill_has_source_evidence(
                "Docker",
                "Python, SQL, Git"
            ),

        "Correct final skill count":
            len(merged_skills) == 5
    }

    print("\n" + "=" * 50)
    print("VALIDATION RESULTS")
    print("=" * 50)

    for name, passed in checks.items():

        print(
            f"{name}: "
            f"{'PASSED' if passed else 'FAILED'}"
        )

    print(
        f"\nValidation checks: "
        f"{sum(checks.values())}/{len(checks)}"
    )

    if all(checks.values()):

        print(
            "\nAI source validation test PASSED!"
        )

    else:

        print(
            "\nAI source validation requires review."
        )


if __name__ == "__main__":

    run_validation_tests()