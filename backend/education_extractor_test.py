
from datetime import date
from backend.education_extractor import (
    extract_candidate_education
)


current_year = date.today().year
past_year = current_year - 2
future_year = current_year + 2


# Format:
# Test name, education text, expected level,
# expected completion status, verification required.

test_cases = [
    (
        "Completed Bachelor",
        f"BS Information Technology - Graduated {past_year}",
        "Bachelor", "completed", False
    ),
    (
        "Completed Master",
        f"MS Computer Science - Completed {past_year}",
        "Master", "completed", False
    ),
    (
        "Completed PhD",
        "PhD Computer Science - Degree awarded",
        "PhD", "completed", False
    ),
    (
        "Completed Diploma",
        "Diploma in Software Engineering - Completed",
        "Diploma", "completed", False
    ),
    (
        "Ongoing Bachelor",
        "BS Information Technology - Currently pursuing",
        "", "unknown", True
    ),
    (
        "Ongoing Master",
        "MS Computer Science - In progress",
        "", "unknown", True
    ),
    (
        "Expected graduation",
        f"BS Computer Science - Expected {future_year}",
        "", "unknown", True
    ),
    (
        "Future education date",
        f"BS Computer Science - {future_year}",
        "", "unknown", True
    ),
    (
        "Completed Bachelor and ongoing Master",
        "BS Information Technology - Completed\n"
        "MS Computer Science - Currently pursuing",
        "Bachelor", "completed", False
    ),
    (
        "Completed Master and ongoing PhD",
        "MS Computer Science - Completed\n"
        "PhD Artificial Intelligence - In progress",
        "Master", "completed", False
    ),
    (
        "Multiple completed degrees",
        "Diploma in IT - Completed\n"
        "Bachelor of IT - Completed\n"
        "Master of IT - Completed",
        "Master", "completed", False
    ),
    (
        "Discontinued degree",
        "BS Computer Science - Discontinued",
        "", "unknown", True
    ),
    (
        "Withdrawn degree",
        "Master of Computer Science - Withdrawn",
        "", "unknown", True
    ),
    (
        "Degree not completed",
        "Bachelor of IT - Not yet completed",
        "", "unknown", True
    ),
    (
        "BSIT abbreviation",
        "BSIT - Graduated",
        "Bachelor", "completed", False
    ),
    (
        "BSCS abbreviation",
        "BSCS - Completed",
        "Bachelor", "completed", False
    ),
    (
        "MSCS abbreviation",
        "MSCS - Graduated",
        "Master", "completed", False
    ),
    (
        "MBA abbreviation",
        "MBA - Completed",
        "Master", "completed", False
    ),
    (
        "Degree without completion information",
        "Bachelor of Information Technology",
        "Bachelor", "unverified", True
    ),
    (
        "Past education dates",
        f"BS Information Technology - {past_year - 4}"
        f" - {past_year}",
        "Bachelor", "assumed_completed", True
    ),
    (
        "Current year without completion statement",
        f"BS Computer Science - {current_year}",
        "Bachelor", "unverified", True
    ),
    (
        "Multiline education entry",
        "BS Information Technology\n"
        "University of Sargodha\n"
        f"Graduated {past_year}",
        "Bachelor", "completed", False
    ),
    (
        "Present employment-style date",
        f"BS Information Technology - {past_year} - Present",
        "", "unknown", True
    ),
    (
        "Semester information",
        "BS Information Technology - 3rd semester",
        "", "unknown", True
    ),
    (
        "PhD candidate",
        "PhD Candidate in Artificial Intelligence",
        "", "unknown", True
    ),
    (
        "Multiple qualifications on one line",
        "Bachelor of IT - Completed; "
        "Master of IT - Currently pursuing",
        "Bachelor", "completed", False
    ),
    (
        "Ambiguous multiple degree levels",
        "Bachelor and Master of Computer Science",
        "", "unknown", True
    ),
    (
        "Empty education section",
        "",
        "", "unknown", True
    ),
    (
        "Ordinary sentence without a degree",
        "I want to be a software developer.",
        "", "unknown", True
    ),
    (
        "Negated degree claim",
        "No Bachelor degree",
        "", "unknown", True
    )
]


passed = 0
failed = 0

print("=" * 65)
print("EDUCATION EXTRACTION REGRESSION TEST")
print("=" * 65)


for index, test in enumerate(test_cases, start=1):

    (
        name,
        education_text,
        expected_level,
        expected_status,
        expected_verification
    ) = test

    result = extract_candidate_education({
        "education": education_text
    })

    expected = {
        "education": expected_level,
        "completionStatus": expected_status,
        "requiresVerification": expected_verification
    }

    actual = {
        "education": result["education"],
        "completionStatus": result["completionStatus"],
        "requiresVerification": result["requiresVerification"]
    }

    print(f"\nTest {index}: {name}")

    if actual == expected:

        print("PASS")
        passed += 1

    else:

        print("FAIL")
        failed += 1

        print("Input:", repr(education_text))
        print("Expected:", expected)
        print("Actual:", actual)
        print("Qualifications:", result["qualifications"])
        print("Warnings:", result["warnings"])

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
