
from backend.job_description_parser import (
    parse_job_description
)


TEST_CASES = [
    (
        "Unknown marketing skills",
        "Graphic Design and Google Analytics.",
        ["Graphic Design", "Google Analytics"]
    ),
    (
        "Unknown technical skills",
        "Celery, RabbitMQ, Redis",
        ["Celery", "RabbitMQ", "Redis"]
    ),
    (
        "Known skills with qualification wording",
        "Docker and AWS knowledge.",
        ["Docker", "AWS"]
    ),
    (
        "Optional skill wording",
        "Docker is a plus.",
        ["Docker"]
    ),
    (
        "Preferred education",
        "Master's degree preferred.",
        []
    ),
    (
        "Preferred experience duration",
        "3 years of Python experience preferred.",
        []
    ),
    (
        "Negated requirement",
        "Docker is not necessary.",
        []
    ),
    (
        "Preferred certification",
        "AWS certification.",
        []
    ),
    (
        "Preferred project",
        "REST API development projects.",
        []
    ),
    (
        "Knowledge prefix",
        "Knowledge of Google Analytics.",
        ["Google Analytics"]
    ),
    (
        "Familiarity prefix",
        "Familiarity with RabbitMQ.",
        ["RabbitMQ"]
    ),
    (
        "Skill alias normalization",
        "Postgres and PostgreSQL.",
        ["PostgreSQL"]
    ),
    (
        "Preferred skill already mandatory",
        "Python and Docker.",
        ["Docker"]
    ),
    (
        "Sensitive qualification",
        "Female candidates preferred.",
        []
    ),
    (
        "Unrelated employment condition",
        "Flexible working hours.",
        []
    ),
    (
        "Mixed-priority requirement",
        "Docker required, AWS preferred.",
        []
    ),
    (
        "Alternative preferred skills",
        "Docker or Kubernetes.",
        []
    ),
    (
        "Negative knowledge statement",
        "No knowledge of Docker.",
        []
    ),
    (
        "Legitimate learning skill",
        "Machine Learning.",
        ["Machine Learning"]
    ),
    (
        "Ampersand-separated skills",
        "Graphic Design & Google Analytics.",
        ["Graphic Design", "Google Analytics"]
    )
]


passed = 0
failed = 0


for index, (
    name,
    qualification,
    expected
) in enumerate(TEST_CASES, start=1):

    text = f"""
Software Developer

REQUIRED SKILLS
Python
SQL

REQUIRED EXPERIENCE
2 years of professional experience.

PREFERRED QUALIFICATIONS
{qualification}
"""

    result = parse_job_description(text)

    actual = result["preferredSkills"]

    mandatory_preserved = (
        set(result["job"]["requiredSkills"])
        == {"Python", "SQL"}
    )

    if (
        set(actual) == set(expected)
        and mandatory_preserved
    ):

        passed += 1

        print(f"PASS {index}: {name}")

    else:

        failed += 1

        print(f"FAIL {index}: {name}")
        print("  Expected:", expected)
        print("  Actual:", actual)

        print(
            "  Mandatory skills:",
            result["job"]["requiredSkills"]
        )


total = passed + failed

print("\n" + "=" * 60)
print("PREFERRED JOB SKILLS TEST RESULTS")
print("=" * 60)
print("Total:", total)
print("Passed:", passed)
print("Failed:", failed)
print(f"Pass rate: {passed / total * 100:.2f}%")
print("=" * 60)

raise SystemExit(1 if failed else 0)
