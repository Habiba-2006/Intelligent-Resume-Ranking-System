from unittest.mock import patch

from backend.hybrid_resume_parser import (
    parse_resume_hybrid
)

from backend.resume_parser import parse_resume

from backend.ai_service import AIServiceError


SAMPLE_RESUME = """
Ali Raza

Backend Developer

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


def candidate_fields_preserved(
    result,
    original
):

    return all(
        result.get(key) == value
        for key, value in original.items()
    )


def run_fallback_tests():

    original = parse_resume(SAMPLE_RESUME)

    checks = {}

    print("=" * 60)
    print("AI FALLBACK VALIDATION")
    print("=" * 60)

    failure_scenarios = [
        (
            "Ollama server unavailable",
            "Unable to connect to Ollama."
        ),
        (
            "AI processing timeout",
            "AI processing timed out."
        ),
        (
            "AI schema validation failure",
            "AI-generated resume data failed schema validation."
        ),
        (
            "Resume exceeds AI processing limit",
            "Resume exceeds the AI processing limit."
        ),
        (
            "Empty AI response",
            "AI returned an empty response."
        ),
        (
            "AI response token limit exceeded",
            "AI response exceeded the token limit."
        )
    ]

    for scenario, error_message in failure_scenarios:

        print("\n" + "-" * 60)
        print(scenario)
        print("-" * 60)

        with patch(
            "backend.hybrid_resume_parser.extract_resume_with_ai",
            side_effect=AIServiceError(error_message)
        ) as mocked_ai:

            result = parse_resume_hybrid(
                SAMPLE_RESUME,
                use_ai=True
            )

        metadata = result["aiMetadata"]

        scenario_checks = {

            "Candidate data preserved":
                candidate_fields_preserved(
                    result,
                    original
                ),

            "Fallback activated":
                metadata["aiFallback"] is True,

            "Rule-based method selected":
                metadata["extractionMethod"]
                == "rule_based",

            "AI not marked as used":
                metadata["aiUsed"] is False,

            "Error recorded":
                metadata["error"] == error_message,

            "AI attempted exactly once":
                mocked_ai.call_count == 1
        }

        for name, passed in scenario_checks.items():

            checks[f"{scenario}: {name}"] = passed

            print(
                f"{name}: "
                f"{'PASSED' if passed else 'FAILED'}"
            )

    print("\n" + "-" * 60)
    print("AI DISABLED MODE")
    print("-" * 60)

    with patch(
        "backend.hybrid_resume_parser.extract_resume_with_ai"
    ) as mocked_ai:

        disabled_result = parse_resume_hybrid(
            SAMPLE_RESUME,
            use_ai=False
        )

    metadata = disabled_result["aiMetadata"]

    disabled_checks = {

        "Candidate data preserved":
            candidate_fields_preserved(
                disabled_result,
                original
            ),

        "AI not requested":
            metadata["aiRequested"] is False,

        "AI not used":
            metadata["aiUsed"] is False,

        "Fallback not incorrectly activated":
            metadata["aiFallback"] is False,

        "Rule-based method selected":
            metadata["extractionMethod"]
            == "rule_based",

        "No AI request performed":
            mocked_ai.call_count == 0,

        "No AI error recorded":
            metadata["error"] is None
    }

    for name, passed in disabled_checks.items():

        checks[f"AI disabled: {name}"] = passed

        print(
            f"{name}: "
            f"{'PASSED' if passed else 'FAILED'}"
        )

    print("\n" + "=" * 60)
    print("FINAL FALLBACK TEST RESULTS")
    print("=" * 60)

    print(
        "Failure scenarios tested:",
        len(failure_scenarios)
    )

    print(
        "AI disabled mode tested: Yes"
    )

    print(
        f"\nTotal checks passed: "
        f"{sum(checks.values())}/{len(checks)}"
    )

    if all(checks.values()):

        print(
            "\nAI fallback validation PASSED!"
        )

    else:

        print(
            "\nAI fallback validation FAILED!"
        )

        for name, passed in checks.items():

            if not passed:
                print("-", name)

        raise SystemExit(1)


if __name__ == "__main__":

    run_fallback_tests()