from backend.skill_normalizer import (
    normalize_skill,
    normalize_skills,
    skills_equivalent
)


def run_skill_tests():

    equivalent_pairs = [
        ("PostgreSQL", "Postgres"),
        ("JavaScript", "JS"),
        ("TypeScript", "TS"),
        ("Kubernetes", "K8s"),
        ("React", "ReactJS"),
        ("React.js", "React JS"),
        ("Node.js", "NodeJS"),
        ("Python", "Python3"),
        ("C++", "CPP"),
        ("C#", "C Sharp"),
        ("Machine Learning", "ML"),
        ("Artificial Intelligence", "AI"),
        ("Natural Language Processing", "NLP"),
        ("AWS", "Amazon Web Services"),
        ("Microsoft SQL Server", "MSSQL"),
        ("REST API", "RESTful APIs"),
        ("FastAPI", "Fast API"),
        ("Object-Oriented Programming", "OOP"),
        ("Data Structures and Algorithms", "DSA"),
        ("Docker", "docker")
    ]

    different_pairs = [
        ("Java", "JavaScript"),
        ("Python", "Django"),
        ("Python", "FastAPI"),
        ("MySQL", "PostgreSQL"),
        ("SQL", "Microsoft SQL Server"),
        ("React", "Angular"),
        ("React", "React Native"),
        ("Docker", "Kubernetes"),
        ("Git", "GitHub"),
        ("C", "C++"),
        ("C++", "C#"),
        ("Machine Learning", "Deep Learning"),
        ("Redis", "MongoDB"),
        ("AWS", "Azure"),
        ("HTML", "CSS")
    ]

    checks = {}

    print("=" * 60)
    print("SKILL EQUIVALENCE VALIDATION")
    print("=" * 60)

    print("\nEQUIVALENT TECHNOLOGIES")
    print("-" * 60)

    for first, second in equivalent_pairs:

        passed = skills_equivalent(
            first,
            second
        )

        label = f"{first} == {second}"

        checks[label] = passed

        print(
            f"{label}: "
            f"{'PASSED' if passed else 'FAILED'}"
        )

    print("\nDIFFERENT TECHNOLOGIES")
    print("-" * 60)

    for first, second in different_pairs:

        passed = not skills_equivalent(
            first,
            second
        )

        label = f"{first} != {second}"

        checks[label] = passed

        print(
            f"{label}: "
            f"{'PASSED' if passed else 'FAILED'}"
        )

    print("\nADDITIONAL VALIDATION")
    print("-" * 60)

    additional_checks = {

        "Case-insensitive matching":
            skills_equivalent(
                "POSTGRES",
                "postgresql"
            ),

        "Whitespace handling":
            skills_equivalent(
                "  ReactJS  ",
                "React"
            ),

        "Unknown skill preserved":
            normalize_skill("Celery") == "Celery",

        "Empty skill handled":
            normalize_skill("   ") == "",

        "Empty skills not equivalent":
            not skills_equivalent("", ""),

        "Duplicate aliases removed":
            normalize_skills([
                "JS",
                "JavaScript",
                "javascript"
            ]) == ["JavaScript"],

        "Unknown skills deduplicated":
            normalize_skills([
                "Redis",
                "redis",
                "REDIS"
            ]) == ["Redis"],

        "Empty list handled":
            normalize_skills([]) == [],

        "Distinct technologies preserved":
            len(normalize_skills([
                "Java",
                "JavaScript",
                "C",
                "C++",
                "C#"
            ])) == 5,

        "Normalization is idempotent":
            normalize_skills(
                normalize_skills([
                    "JS",
                    "Postgres",
                    "ReactJS",
                    "Redis"
                ])
            ) == [
                "JavaScript",
                "PostgreSQL",
                "React",
                "Redis"
            ]
    }

    for name, passed in additional_checks.items():

        checks[name] = passed

        print(
            f"{name}: "
            f"{'PASSED' if passed else 'FAILED'}"
        )

    print("\n" + "=" * 60)
    print("FINAL TEST RESULTS")
    print("=" * 60)

    print(
        "Equivalent technology tests:",
        len(equivalent_pairs)
    )

    print(
        "Different technology tests:",
        len(different_pairs)
    )

    print(
        "Additional validation tests:",
        len(additional_checks)
    )

    print(
        f"\nTotal checks passed: "
        f"{sum(checks.values())}/{len(checks)}"
    )

    if all(checks.values()):

        print(
            "\nSkill equivalence validation PASSED!"
        )

    else:

        print(
            "\nSkill equivalence validation FAILED!"
        )

        print("\nFailed checks:")

        for name, passed in checks.items():

            if not passed:
                print("-", name)

        raise SystemExit(1)


if __name__ == "__main__":

    run_skill_tests()