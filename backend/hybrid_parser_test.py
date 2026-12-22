import json

from backend.hybrid_resume_parser import (
    parse_resume_hybrid
)


SAMPLE_RESUME = """
Ali Raza

Backend Software Developer

Professional Summary:
Backend developer with 2 years of professional
experience.

Technical Skills:
Python, SQL, FastAPI, Django, PostgreSQL,
Docker, Git, Redis, Celery.

Education:
Bachelor of Science in Computer Science.

Projects:
E-Commerce Backend API
Task Management System

Certifications:
AWS Certified Cloud Practitioner

Additional Qualifications:
Technical documentation
Agile software development
"""


if __name__ == "__main__":

    print("=" * 50)
    print("HYBRID RESUME EXTRACTION")
    print("=" * 50)

    result = parse_resume_hybrid(
        SAMPLE_RESUME,
        use_ai=True
    )

    print(
        json.dumps(
            result,
            indent=4,
            ensure_ascii=False
        )
    )

    expected_skills = {
        "Python",
        "SQL",
        "FastAPI",
        "Django",
        "PostgreSQL",
        "Docker",
        "Git",
        "Redis",
        "Celery"
    }

    metadata = result["aiMetadata"]

    checks = {
        "Correct name":
            result["name"] == "Ali Raza",

        "All nine skills extracted":
            set(result["skills"]) == expected_skills,

        "Experience preserved":
            result["experience"] == 2.0,

        "Education normalized":
            result["education"] == "Bachelor",

        "Projects preserved":
            result["projects"] == [
                "E-Commerce Backend API",
                "Task Management System"
            ],

        "Certifications preserved":
            result["certifications"] == [
                "AWS Certified Cloud Practitioner"
            ],

        "Additional qualifications preserved":
            result["additionalQualifications"] == [
                "Technical documentation",
                "Agile software development"
            ],

        "Experience source preserved":
            result["experienceDetails"]["source"]
            == "resume_claim",

        "Experience warning preserved":
            any(
                "resume claim" in warning
                for warning in result["warnings"]
            ),

        "AI successfully used":
            metadata["aiUsed"] is True,

        "Two additional skills discovered":
            set(metadata["addedSkills"]) == {
                "Redis",
                "Celery"
            },

        "No unsupported AI skills accepted":
            metadata["rejectedSkills"] == []
            and metadata["skillEvidenceChecked"]
    }

    print("\n" + "=" * 50)
    print("HYBRID EXTRACTION ACCURACY TEST")
    print("=" * 50)

    for name, passed in checks.items():

        print(
            f"{name}: "
            f"{'PASSED' if passed else 'FAILED'}"
        )

    print(
        f"\nAccuracy checks: "
        f"{sum(checks.values())}/{len(checks)}"
    )

    if all(checks.values()):

        print("\nHybrid extraction test PASSED!")

    else:

        print("\nHybrid extraction requires review.")