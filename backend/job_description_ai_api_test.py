
import json
import time
import httpx

from pathlib import Path


API_URL = (
    "http://127.0.0.1:8000"
    "/upload-job-description"
)

TEST_DIR = (
    Path(__file__).resolve().parent
    / "tests"
    / "test_job_descriptions"
)


TEST_CASES = [
    {
        "filename": "python_backend_developer.pdf",
        "title": "Python Backend Developer",
        "skills": [
            "Python",
            "FastAPI",
            "PostgreSQL"
        ],
        "experience": 2.0,
        "education": "Bachelor",
        "preferredSkills": [
            "Docker",
            "AWS"
        ]
    },
    {
        "filename": "digital_marketing_specialist.docx",
        "title": "Digital Marketing Specialist",
        "skills": [
            "Digital Marketing",
            "SEO",
            "Content Writing",
            "Social Media Management",
            "Market Research",
            "Microsoft Excel"
        ],
        "experience": 3.0,
        "education": "Bachelor",
        "preferredSkills": [
            "Graphic Design",
            "Google Analytics"
        ]
    },
    {
        "filename": "junior_software_developer.pdf",
        "title": "Junior Software Developer",
        "skills": [
            "SQL",
            "Git"
        ],
        "experience": None,
        "education": "",
        "preferredSkills": [
            "Docker"
        ]
    },
    {
        "filename": "data_analyst_table.docx",
        "title": "Data Analyst",
        "skills": [
            "Python",
            "SQL",
            "Microsoft Excel",
            "Power BI"
        ],
        "experience": 2.0,
        "education": "Bachelor",
        "preferredSkills": [
            "Tableau"
        ]
    }
]


passed = 0
failed = 0
failed_checks = []


def check(name, condition):

    global passed, failed

    if condition:

        passed += 1

        print("PASS:", name)

    else:

        failed += 1

        failed_checks.append(name)

        print("FAIL:", name)


# ==========================================
# LIVE AI DOCUMENT UPLOAD TESTING
# ==========================================

total_start = time.perf_counter()

with httpx.Client(timeout=180.0) as client:

    for index, test in enumerate(
        TEST_CASES,
        start=1
    ):

        filename = test["filename"]

        path = TEST_DIR / filename

        print("\n" + "=" * 65)
        print(f"TEST {index}: {filename}")
        print("=" * 65)

        if not path.is_file():

            check(
                f"{filename}: Document exists",
                False
            )

            continue

        mime = (
            "application/pdf"
            if path.suffix.lower() == ".pdf"
            else (
                "application/vnd.openxmlformats-"
                "officedocument.wordprocessingml.document"
            )
        )

        start = time.perf_counter()

        try:

            with path.open("rb") as document:

                response = client.post(

                    API_URL,

                    files={
                        "file": (
                            filename,
                            document,
                            mime
                        )
                    },

                    data={
                        "useAI": "true"
                    }
                )

            elapsed = round(
                time.perf_counter() - start,
                2
            )

            print(
                "HTTP Status:",
                response.status_code
            )

            print(
                "Processing time:",
                elapsed,
                "seconds"
            )

            try:

                result = response.json()

            except ValueError:

                print(response.text)

                check(
                    f"{filename}: Valid JSON",
                    False
                )

                continue

            print(
                json.dumps(
                    result,
                    indent=4,
                    ensure_ascii=False
                )
            )

            check(
                f"{filename}: Successful upload",
                response.status_code == 200
            )

            if response.status_code != 200:

                continue

            data = result.get("data", {})

            job = data.get("job", {})

            metadata = data.get(
                "aiMetadata",
                {}
            )

            check(
                f"{filename}: Hybrid extraction",
                data.get("extractionMethod")
                == "hybrid"
            )

            check(
                f"{filename}: AI requested",
                metadata.get("aiRequested")
                is True
            )

            check(
                f"{filename}: AI actually used",
                metadata.get("aiUsed")
                is True
            )

            check(
                f"{filename}: No fallback",
                metadata.get("aiFallback")
                is False
            )

            check(
                f"{filename}: Schema validated",
                metadata.get("schemaValidated")
                is True
            )

            check(
                f"{filename}: Skill evidence checked",
                metadata.get("skillEvidenceChecked")
                is True
            )

            check(
                f"{filename}: Correct job title",
                job.get("title")
                == test["title"]
            )

            check(
                f"{filename}: Mandatory skills preserved",
                set(job.get("requiredSkills", []))
                == set(test["skills"])
            )

            check(
                f"{filename}: Experience preserved",
                "requiredExperience" in job
                and job["requiredExperience"]
                == test["experience"]
            )

            check(
                f"{filename}: Education preserved",
                job.get("requiredEducation")
                == test["education"]
            )

            check(
                f"{filename}: Preferred skills preserved",
                set(data.get("preferredSkills", []))
                == set(test["preferredSkills"])
            )

            check(
                f"{filename}: Recruiter review required",
                data.get("requiresReview")
                is True
            )

            check(
                f"{filename}: No false source validation",
                metadata.get("sourceValidated")
                is False
            )

        except httpx.RequestError as error:

            print("API error:", error)

            check(
                f"{filename}: API connection",
                False
            )


# ==========================================
# FINAL SUMMARY
# ==========================================

total = passed + failed

total_elapsed = round(
    time.perf_counter() - total_start,
    2
)

print("\n" + "=" * 65)
print("LIVE AI JOB DESCRIPTION UPLOAD RESULTS")
print("=" * 65)

print("Documents scheduled:", len(TEST_CASES))
print("Total checks:", total)
print("Passed:", passed)
print("Failed:", failed)

if total:

    print(
        f"Pass rate: {passed / total * 100:.2f}%"
    )

print(
    "Total processing time:",
    total_elapsed,
    "seconds"
)

if failed_checks:

    print("\nFAILED CHECKS:")

    for name in failed_checks:

        print("-", name)

print("=" * 65)

raise SystemExit(
    1 if failed or total != 56 else 0
)
