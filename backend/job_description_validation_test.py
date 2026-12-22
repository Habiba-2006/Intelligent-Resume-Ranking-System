
import httpx

from io import BytesIO
from docx import Document


API_URL = (
    "http://127.0.0.1:8000"
    "/upload-job-description"
)

MAX_FILE_SIZE = 10 * 1024 * 1024


# ==========================================
# CREATE EMPTY DOCX DOCUMENT
# ==========================================

empty_document = Document()

buffer = BytesIO()

empty_document.save(buffer)

empty_docx_content = buffer.getvalue()


# ==========================================
# INVALID FILE TEST CASES
# ==========================================

TEST_CASES = [
    {
        "name": "Unsupported TXT file",
        "filename": "job_description.txt",
        "content": b"Python Developer",
        "mime": "text/plain",
        "expected": 400
    },
    {
        "name": "Unsupported PNG file",
        "filename": "job_description.png",
        "content": b"Invalid image content",
        "mime": "image/png",
        "expected": 400
    },
    {
        "name": "Empty PDF file",
        "filename": "empty.pdf",
        "content": b"",
        "mime": "application/pdf",
        "expected": 400
    },
    {
        "name": "Empty DOCX file",
        "filename": "empty.docx",
        "content": b"",
        "mime": "application/octet-stream",
        "expected": 400
    },
    {
        "name": "Corrupted PDF file",
        "filename": "corrupted.pdf",
        "content": b"This is not a valid PDF.",
        "mime": "application/pdf",
        "expected": 400
    },
    {
        "name": "Corrupted DOCX file",
        "filename": "corrupted.docx",
        "content": b"This is not a valid DOCX.",
        "mime": "application/octet-stream",
        "expected": 400
    },
    {
        "name": "Oversized document",
        "filename": "oversized.pdf",
        "content": b"A" * (MAX_FILE_SIZE + 1),
        "mime": "application/pdf",
        "expected": 413
    },
    {
        "name": "DOCX without readable text",
        "filename": "blank_document.docx",
        "content": empty_docx_content,
        "mime": "application/octet-stream",
        "expected": 400
    }
]


passed = 0
failed = 0


# ==========================================
# EXECUTE VALIDATION TESTS
# ==========================================

with httpx.Client(timeout=60.0) as client:

    for index, test in enumerate(
        TEST_CASES,
        start=1
    ):

        print("\n" + "=" * 65)

        print(
            f"TEST {index}: {test['name']}"
        )

        print("=" * 65)

        try:

            response = client.post(

                API_URL,

                files={
                    "file": (
                        test["filename"],
                        test["content"],
                        test["mime"]
                    )
                },

                data={
                    "useAI": "false"
                }
            )

            print(
                "Expected status:",
                test["expected"]
            )

            print(
                "Actual status:",
                response.status_code
            )

            try:

                result = response.json()

            except ValueError:

                result = {}

            detail = result.get("detail")

            print(
                "Error message:",
                detail
            )

            valid_error = (
                response.status_code
                == test["expected"]

                and isinstance(detail, str)

                and bool(detail.strip())

                and "traceback" not in detail.lower()

                and "data" not in result
            )

            if valid_error:

                passed += 1

                print(
                    "PASS: Invalid document "
                    "correctly rejected."
                )

            else:

                failed += 1

                print(
                    "FAIL: Unexpected validation response."
                )

        except httpx.RequestError as error:

            failed += 1

            print(
                "FAIL: API connection error:",
                error
            )


# ==========================================
# FINAL TEST SUMMARY
# ==========================================

total = passed + failed

print("\n" + "=" * 65)
print("JOB DESCRIPTION FILE VALIDATION RESULTS")
print("=" * 65)

print("Total tests:", total)
print("Passed:", passed)
print("Failed:", failed)

print(
    f"Pass rate: {passed / total * 100:.2f}%"
)

print("=" * 65)

raise SystemExit(1 if failed else 0)
