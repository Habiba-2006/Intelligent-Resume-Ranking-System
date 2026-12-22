
from datetime import date

from backend.experience_extractor import (
    extract_candidate_experience
)


# Fixed reference date for repeatable testing.
TODAY = date(2026, 11, 27)


# Format:
# Test name, resume sections, expected years,
# expected experience source.

test_cases = [
    (
        "Standard employment dates",
        {"experience": "January 2022 - December 2023"},
        2.0, "employment_dates"
    ),
    (
        "Abbreviated month names",
        {"experience": "Jan 2022 - Dec 2023"},
        2.0, "employment_dates"
    ),
    (
        "September abbreviation",
        {"experience": "Sept 2022 - Aug 2024"},
        2.0, "employment_dates"
    ),
    (
        "Numeric month and year",
        {"experience": "01/2022 - 12/2023"},
        2.0, "employment_dates"
    ),
    (
        "ISO-style dates",
        {"experience": "2022-01 - 2023-12"},
        2.0, "employment_dates"
    ),
    (
        "Year slash month dates",
        {"experience": "2022/01 - 2023/12"},
        2.0, "employment_dates"
    ),
    (
        "En dash separator",
        {"experience": "Jan 2022 \u2013 Dec 2023"},
        2.0, "employment_dates"
    ),
    (
        "Em dash separator",
        {"experience": "Jan 2022 \u2014 Dec 2023"},
        2.0, "employment_dates"
    ),
    (
        "To separator",
        {"experience": "Jan 2022 to Dec 2023"},
        2.0, "employment_dates"
    ),
    (
        "Until separator",
        {"experience": "Jan 2022 until Dec 2023"},
        2.0, "employment_dates"
    ),
    (
        "Overlapping employment periods",
        {
            "experience":
                "Jan 2022 - Dec 2023\n"
                "Jan 2023 - Jun 2024"
        },
        2.5, "employment_dates"
    ),
    (
        "Separate employment periods",
        {
            "experience":
                "Jan 2021 - Dec 2021\n"
                "Jan 2023 - Dec 2023"
        },
        2.0, "employment_dates"
    ),
    (
        "Duplicate employment dates",
        {
            "experience":
                "Jan 2022 - Dec 2023\n"
                "Jan 2022 - Dec 2023"
        },
        2.0, "employment_dates"
    ),
    (
        "Employment interval inside another",
        {
            "experience":
                "Jan 2022 - Dec 2023\n"
                "Mar 2022 - Aug 2022"
        },
        2.0, "employment_dates"
    ),
    (
        "Consecutive employment periods",
        {
            "experience":
                "Jan 2022 - Dec 2022\n"
                "Jan 2023 - Dec 2023"
        },
        2.0, "employment_dates"
    ),
    (
        "Current employment",
        {"experience": "Jan 2025 - Present"},
        1.91, "employment_dates"
    ),
    (
        "Current employment alternative",
        {"experience": "Jan 2025 - Ongoing"},
        1.91, "employment_dates"
    ),
    (
        "Six months experience claim",
        {"summary": "6 months of experience"},
        0.5, "resume_claim"
    ),
    (
        "Eighteen months experience claim",
        {"summary": "18 months of experience"},
        1.5, "resume_claim"
    ),
    (
        "Combined years and months",
        {
            "summary":
                "2 years and 6 months of experience"
        },
        2.5, "resume_claim"
    ),
    (
        "Decimal experience",
        {"summary": "2.5 years of experience"},
        2.5, "resume_claim"
    ),
    (
        "Minimum experience claim",
        {"summary": "3+ years of experience"},
        3.0, "resume_claim"
    ),
    (
        "Inline experience claim",
        {"summary": "Experience: 4 years"},
        4.0, "resume_claim"
    ),
    (
        "Abbreviated duration",
        {"summary": "Experience: 2 yrs 6 mos"},
        2.5, "resume_claim"
    ),
    (
        "Professional experience claim",
        {
            "summary":
                "5 years of professional experience"
        },
        5.0, "resume_claim"
    ),
    (
        "Header experience claim",
        {
            "header":
                "Zain Malik\n"
                "Developer with 3 years of experience"
        },
        3.0, "resume_claim"
    ),
    (
        "Explicit zero experience",
        {"summary": "No professional experience"},
        0.0, "resume_claim"
    ),
    (
        "Explicit zero alternative",
        {"summary": "Experience: None"},
        0.0, "resume_claim"
    ),
    (
        "Fresh graduate without duration",
        {"summary": "Fresh graduate"},
        None, "unknown"
    ),
    (
        "Empty experience information",
        {},
        None, "unknown"
    ),
    (
        "Future employment start",
        {"experience": "Jan 2028 - Dec 2029"},
        None, "unknown"
    ),
    (
        "Reversed employment dates",
        {"experience": "Jan 2024 - Dec 2022"},
        None, "unknown"
    ),
    (
        "Invalid numeric month",
        {"experience": "13/2022 - 12/2023"},
        None, "unknown"
    ),
    (
        "Implausible duration",
        {"summary": "100 years of experience"},
        None, "unknown"
    ),
    (
        "Dates take priority over claims",
        {
            "summary": "5 years of experience",
            "experience": "Jan 2022 - Dec 2023"
        },
        2.0, "employment_dates"
    ),
    (
        "Conservative year-only dates",
        {"experience": "2020 - 2023"},
        2.0, "employment_dates"
    ),
    (
        "Negated duration claim",
        {
            "summary":
                "Does not have 5 years of experience"
        },
        None, "unknown"
    ),
    (
        "Conflicting experience claims",
        {
            "summary":
                "5 years of experience.\n"
                "Experience: 3 years"
        },
        3.0, "resume_claim"
    ),
    (
        "Education dates excluded",
        {
            "education":
                "BS Information Technology\n"
                "Jan 2020 - Dec 2023"
        },
        None, "unknown"
    ),
    (
        "Skill-specific zero is not total zero",
        {
            "summary":
                "No experience with Docker"
        },
        None, "unknown"
    )
]


# Verify important warnings as well as values.

expected_warnings = {
    11: "Overlapping employment periods",
    13: "Overlapping employment periods",
    14: "Overlapping employment periods",
    22: "minimum duration",
    31: "future employment start date",
    32: "could not be reliably calculated",
    33: "invalid employment date range",
    34: "implausible experience claim",
    35: "Claimed experience differs",
    36: "Year-only employment dates",
    38: "Multiple experience durations"
}


passed = 0
failed = 0

print("=" * 65)
print("EXPERIENCE EXTRACTION REGRESSION TEST")
print("=" * 65)


for index, test in enumerate(test_cases, start=1):

    (
        name,
        sections,
        expected_years,
        expected_source
    ) = test

    result = extract_candidate_experience(
        sections,
        today=TODAY
    )

    expected = {
        "years": expected_years,
        "source": expected_source
    }

    actual = {
        "years": result["years"],
        "source": result["source"]
    }

    warning_fragment = expected_warnings.get(index)

    warning_passed = True

    if warning_fragment:

        warning_passed = any(
            warning_fragment.casefold()
            in warning.casefold()
            for warning in result["warnings"]
        )

    print(f"\nTest {index}: {name}")

    if actual == expected and warning_passed:

        print("PASS")
        passed += 1

    else:

        print("FAIL")
        failed += 1

        print("Input:", sections)
        print("Expected:", expected)
        print("Actual:", actual)

        print(
            "Claimed years:",
            result["claimedYears"]
        )

        print(
            "Calculated years:",
            result["calculatedYears"]
        )

        print("Warnings:", result["warnings"])

        if not warning_passed:

            print(
                "Missing expected warning:",
                warning_fragment
            )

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
