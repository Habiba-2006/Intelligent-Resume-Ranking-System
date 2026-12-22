
import json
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

TEST_FILES = [
    "python_backend_developer.pdf",
    "digital_marketing_specialist.docx",
    "junior_software_developer.pdf",
    "data_analyst_table.docx"
]

MIME_TYPES = {
    ".pdf": "application/pdf",
    ".docx": (
        "application/vnd.openxmlformats-"
        "officedocument.wordprocessingml.document"
    )
}

passed = 0
failed = 0


# ==========================================
# TEST ALL DOCUMENTS IN FAST MODE
# ==========================================

with httpx.Client(timeout=60.0) as client:

    for index, filename in enumerate(
        TEST_FILES,
        start=1
    ):

        print("\n" + "=" * 65)
        print(f"TEST {index}: {filename}")
        print("=" * 65)

        path = TEST_DIR / filename

        if not path.is_file():

            print("FAIL: Test document not found.")

            failed += 1
            continue

        try:

            with path.open("rb") as document:

                response = client.post(

                    API_URL,

                    files={
                        "file": (
                            filename,
                            document,
                            MIME_TYPES[path.suffix]
                        )
                    },

                    data={
                        "useAI": "false"
                    }
                )

            print(
                "HTTP Status:",
                response.status_code
            )

            try:

                result = response.json()

            except ValueError:

                print(response.text)

                failed += 1
                continue

            print(
                json.dumps(
                    result,
                    indent=4,
                    ensure_ascii=False
                )
            )

            if response.status_code != 200:

                print("FAIL: Upload unsuccessful.")

                failed += 1
                continue

            data = result.get("data", {})

            job = data.get("job", {})

            metadata = data.get(
                "aiMetadata",
                {}
            )

            valid_response = (

                data.get("filename") == filename

                and data.get(
                    "characterCount",
                    0
                ) > 0

                and bool(
                    data.get("extractedText")
                )

                and bool(job.get("title"))

                and data.get(
                    "extractionMethod"
                ) == "rule_based"

                and data.get(
                    "requiresReview"
                ) is True

                and metadata.get(
                    "aiRequested"
                ) is False

                and metadata.get(
                    "aiUsed"
                ) is False
            )

            if valid_response:

                print(
                    "\nPASS: Document uploaded "
                    "and parsed successfully."
                )

                passed += 1

            else:

                print(
                    "\nFAIL: Unexpected response structure."
                )

                failed += 1

        except httpx.RequestError as error:

            print(
                "FAIL: API connection error:",
                error
            )

            failed += 1


# ==========================================
# FINAL SUMMARY
# ==========================================

total = passed + failed

print("\n" + "=" * 65)
print("JOB DESCRIPTION DOCUMENT UPLOAD TEST RESULTS")
print("=" * 65)

print("Processing mode: Fast")
print("Total documents:", total)
print("Passed:", passed)
print("Failed:", failed)

if total:

    print(
        f"Pass rate: {passed / total * 100:.2f}%"
    )

print("=" * 65)

raise SystemExit(1 if failed else 0)
