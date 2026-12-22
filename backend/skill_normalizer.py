import re
import unicodedata


SKILL_ALIASES = {

    # Programming languages

    "Python": [
        "Python",
        "Python3",
        "Python 3"
    ],

    "JavaScript": [
        "JavaScript",
        "JS",
        "ECMAScript"
    ],

    "TypeScript": [
        "TypeScript",
        "TS"
    ],

    "C++": [
        "C++",
        "CPP",
        "C Plus Plus"
    ],

    "C#": [
        "C#",
        "C Sharp",
        "CSharp"
    ],

    # Frontend technologies

    "React": [
        "React",
        "React.js",
        "ReactJS",
        "React JS"
    ],

    "Vue.js": [
        "Vue",
        "Vue.js",
        "VueJS",
        "Vue JS"
    ],

    "Next.js": [
        "Next.js",
        "NextJS",
        "Next JS"
    ],

    # Backend technologies

    "Node.js": [
        "Node.js",
        "NodeJS",
        "Node JS"
    ],

    "FastAPI": [
        "FastAPI",
        "Fast API"
    ],

    "Express.js": [
        "Express.js",
        "ExpressJS",
        "Express JS"
    ],

    # Databases

    "PostgreSQL": [
        "PostgreSQL",
        "Postgres",
        "Postgre SQL"
    ],

    "MySQL": [
        "MySQL",
        "My SQL"
    ],

    "MongoDB": [
        "MongoDB",
        "Mongo DB"
    ],

    "Microsoft SQL Server": [
        "Microsoft SQL Server",
        "MS SQL Server",
        "MSSQL",
        "SQL Server"
    ],

    # DevOps and cloud

    "Kubernetes": [
        "Kubernetes",
        "K8s"
    ],

    "AWS": [
        "AWS",
        "Amazon Web Services"
    ],

    "Azure": [
        "Azure",
        "Microsoft Azure"
    ],

    "Google Cloud Platform": [
        "Google Cloud Platform",
        "GCP",
        "Google Cloud"
    ],

    # Artificial intelligence

    "Machine Learning": [
        "Machine Learning",
        "ML"
    ],

    "Artificial Intelligence": [
        "Artificial Intelligence",
        "AI"
    ],

    "Natural Language Processing": [
        "Natural Language Processing",
        "NLP"
    ],

    "TensorFlow": [
        "TensorFlow",
        "Tensor Flow"
    ],

    "PyTorch": [
        "PyTorch",
        "Py Torch"
    ],

    # Software development

    "REST API": [
        "REST API",
        "REST APIs",
        "RESTful API",
        "RESTful APIs"
    ],

    "Continuous Integration": [
        "Continuous Integration",
        "CI"
    ],

    "Object-Oriented Programming": [
        "Object-Oriented Programming",
        "Object Oriented Programming",
        "OOP"
    ],

    "Data Structures and Algorithms": [
        "Data Structures and Algorithms",
        "Data Structures & Algorithms",
        "DSA"
    ]
}


def normalize_key(value: str):

    value = unicodedata.normalize(
        "NFKC",
        value
    )

    value = re.sub(
        r"\s+",
        " ",
        value
    )

    return value.strip().casefold()


# Build reverse alias lookup

ALIAS_LOOKUP = {}

for canonical_name, aliases in SKILL_ALIASES.items():

    for alias in [canonical_name, *aliases]:

        key = normalize_key(alias)

        existing = ALIAS_LOOKUP.get(key)

        if (
            existing is not None
            and existing != canonical_name
        ):

            raise ValueError(
                f"Conflicting skill alias: {alias}"
            )

        ALIAS_LOOKUP[key] = canonical_name


def normalize_skill(skill: str):

    if not isinstance(skill, str):

        raise ValueError(
            "Skill must be a string."
        )

    skill = skill.strip()

    if not skill:

        return ""

    key = normalize_key(skill)

    return ALIAS_LOOKUP.get(
        key,
        skill
    )


def normalize_skills(skills: list[str]):

    normalized_skills = []

    seen = set()

    for skill in skills:

        canonical = normalize_skill(skill)

        if not canonical:

            continue

        key = normalize_key(canonical)

        if key not in seen:

            normalized_skills.append(canonical)

            seen.add(key)

    return normalized_skills


def skills_equivalent(
    first_skill: str,
    second_skill: str
):

    first = normalize_skill(first_skill)

    second = normalize_skill(second_skill)

    if not first or not second:

        return False

    return (
        normalize_key(first)
        == normalize_key(second)
    )


if __name__ == "__main__":

    import json

    sample_skills = [
        "Python",
        "python3",
        "JS",
        "JavaScript",
        "ReactJS",
        "Postgres",
        "PostgreSQL",
        "K8s",
        "Docker",
        "Redis",
        "Celery"
    ]

    print("=" * 50)
    print("SKILL NORMALIZATION SERVICE")
    print("=" * 50)

    print("\nCanonical skill groups:")

    print(len(SKILL_ALIASES))

    print("\nRegistered lookup entries:")

    print(len(ALIAS_LOOKUP))

    print("\nOriginal skills:")

    print(
        json.dumps(
            sample_skills,
            indent=4
        )
    )

    normalized = normalize_skills(
        sample_skills
    )

    print("\nNormalized skills:")

    print(
        json.dumps(
            normalized,
            indent=4
        )
    )

    print(
        "\nOriginal skill count:",
        len(sample_skills)
    )

    print(
        "Normalized skill count:",
        len(normalized)
    )

    print(
        "\nSkill normalization completed."
    )