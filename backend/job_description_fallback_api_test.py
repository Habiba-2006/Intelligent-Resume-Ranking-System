
import json
import time
import httpx

from pathlib import Path


BASE_URL = "http://127.0.0.1:8000"

API_URL = BASE_URL + "/upload-job-description"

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

passed = 0
failed = 0


def check(name, condition):

    global passed, failed

    if condition:

        passed += 1
        print("PASS:", name)

    else:

        failed += 1
        print("FAIL:", name)


def upload_document(client, filename, use_ai):

    path = TEST_DIR / filename

    mime = (
        "application/pdf"
        if path.suffix.lower() == ".pdf"
        else (
            "application/vnd.openxmlformats-"
            "officedocument.wordprocessingml.document"
        )
    )

    with path.open("rb") as document:

        return client.post(

            API_URL,

            files={
                "file": (
                    filename,
                    document,
                    mime
                )
            },

            data={
                "useAI": (
                    "true" if use_ai else "false"
                )
            }
        )


# ==========================================
# VERIFY AI SERVICE IS UNAVAILABLE
# ==========================================

try:

    response = httpx.get(
        "http://127.0.0.1:11434/api/tags",
        timeout=3.0
    )

    if response.status_code == 200:

        print(
            "STOP: Ollama is still running."
        )

        print(
            "Close Ollama before running "
            "the fallback tests."
        )

        raise SystemExit(1)

except httpx.RequestError:

    print(
        "Ollama is unreachable. "
        "Starting fallback tests."
    )


# ==========================================
# LIVE FALLBACK TESTS
# ==========================================

start = time.perf_counter()

with httpx.Client(timeout=180.0) as client:

    for index, filename in enumerate(
        TEST_FILES,
        start=1
    ):

        print("\n" + "=" * 65)
        print(f"TEST {index}: {filename}")
        print("=" * 65)

        try:

            # Obtain normal Fast mode results.

            standard_response = upload_document(
                client,
                filename,
                False
            )

            # Request AI while Ollama is offline.

            fallback_response = upload_document(
                client,
                filename,
                True
            )

            check(
                f"{filename}: Standard upload successful",
                standard_response.status_code == 200
            )

            check(
                f"{filename}: Fallback upload successful",
                fallback_response.status_code == 200
            )

            if (
                standard_response.status_code != 200
                or fallback_response.status_code != 200
            ):

                print(standard_response.text)
                print(fallback_response.text)

                continue

            standard = (
                standard_response.json()["data"]
            )

            fallback = (
                fallback_response.json()["data"]
            )

            metadata = fallback.get(
                "aiMetadata",
                {}
            )

            print(
                json.dumps(
                    fallback,
                    indent=4,
                    ensure_ascii=False
                )
            )

            check(
                f"{filename}: AI was requested",
                metadata.get("aiRequested") is True
            )

            check(
                f"{filename}: AI was not used",
                metadata.get("aiUsed") is False
            )

            check(
                f"{filename}: Automatic fallback activated",
                metadata.get("aiFallback") is True
            )

            check(
                f"{filename}: Standard extraction used",
                fallback.get("extractionMethod")
                == "rule_based"
            )

            check(
                f"{filename}: Job requirements preserved",
                fallback.get("job")
                == standard.get("job")
            )

            check(
                f"{filename}: Preferred skills preserved",
                fallback.get("preferredSkills")
                == standard.get("preferredSkills")
            )

            check(
                f"{filename}: Original text preserved",
                fallback.get("extractedText")
                == standard.get("extractedText")
            )

            check(
                f"{filename}: AI error recorded",
                bool(metadata.get("error"))
            )

            check(
                f"{filename}: Fallback warning present",
                any(
                    "AI-assisted extraction was unavailable"
                    in warning
                    for warning in fallback.get(
                        "warnings",
                        []
                    )
                )
            )

            check(
                f"{filename}: Recruiter review required",
                fallback.get("requiresReview") is True
            )

        except (
            httpx.RequestError,
            ValueError,
            KeyError
        ) as error:

            check(
                f"{filename}: API processing",
                False
            )

            print("Error:", error)


# ==========================================
# FINAL SUMMARY
# ==========================================

total = passed + failed

elapsed = round(
    time.perf_counter() - start,
    2
)

print("\n" + "=" * 65)
print("LIVE JOB DESCRIPTION FALLBACK RESULTS")
print("=" * 65)

print("Documents:", len(TEST_FILES))
print("Total checks:", total)
print("Passed:", passed)
print("Failed:", failed)

if total:

    print(
        f"Pass rate: {passed / total * 100:.2f}%"
    )

print("Processing time:", elapsed, "seconds")
print("=" * 65)

raise SystemExit(
    1 if failed or total != 48 else 0
)
