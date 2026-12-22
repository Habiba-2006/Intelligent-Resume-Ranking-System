
from io import BytesIO
from unittest.mock import patch

import httpx

from fastapi.testclient import TestClient
from pypdf import PdfReader

from backend.main import app
from backend.database import get_connection


BASE_URL = "http://127.0.0.1:8000"

EXPORT_URL = (
    f"{BASE_URL}/ranking-history/34/export/pdf"
)

results = []


def check(description, condition):

    passed = bool(condition)

    results.append(passed)

    print(
        f"{'PASS' if passed else 'FAIL'}: "
        f"{description}"
    )


def get_database_counts():

    tables = [
        "jobs",
        "candidates",
        "uploaded_resumes",
        "ranking_sessions",
        "ranking_results",
    ]

    counts = {}

    with get_connection() as connection:

        with connection.cursor() as cursor:

            for table in tables:

                cursor.execute(
                    f"SELECT COUNT(*) FROM {table}"
                )

                counts[table] = cursor.fetchone()[0]

            cursor.execute("""
                SELECT COUNT(*)
                FROM candidates
                WHERE photo_data IS NOT NULL
            """)

            counts["photographs"] = cursor.fetchone()[0]

    return counts


def count_images(pdf_bytes):

    reader = PdfReader(BytesIO(pdf_bytes))

    return sum(
        len(page.images)
        for page in reader.pages
    )


before_counts = get_database_counts()

print("\nPDF EXPORT ENDPOINT TESTS")
print("=" * 60)


# ==========================================================
# GROUP 1: DEFAULT PDF EXPORT
# ==========================================================

print("\nGROUP 1: Default PDF Export")

response = httpx.get(
    EXPORT_URL,
    timeout=60
)

check(
    "Default export returns HTTP 200",
    response.status_code == 200
)

check(
    "Correct PDF content type",
    response.headers.get("content-type")
    == "application/pdf"
)

check(
    "Valid PDF signature",
    response.content.startswith(b"%PDF-")
)

check(
    "Attachment download header present",
    response.headers.get(
        "content-disposition", ""
    ).startswith("attachment;")
)

check(
    "Correct default filename",
    response.headers.get(
        "content-disposition", ""
    ) == (
        'attachment; filename="'
        'ResumeRank_Photograph_Integration_Test'
        '_Session_34.pdf"'
    )
)

check(
    "Browser caching disabled",
    response.headers.get("cache-control")
    == "no-store"
)

check(
    "Content type sniffing disabled",
    response.headers.get("x-content-type-options")
    == "nosniff"
)

check(
    "Download filename exposed to frontend",
    "content-disposition" in response.headers.get(
        "access-control-expose-headers", ""
    ).lower()
)

check(
    "Default report contains no photographs",
    count_images(response.content) == 0
)


# ==========================================================
# GROUP 2: PHOTOGRAPH-ENABLED EXPORT
# ==========================================================

print("\nGROUP 2: Photograph Enabled Export")

photo_response = httpx.get(
    EXPORT_URL,
    params={"include_photos": "true"},
    timeout=60
)

check(
    "Photograph export returns HTTP 200",
    photo_response.status_code == 200
)

check(
    "Photograph report is a valid PDF",
    photo_response.content.startswith(b"%PDF-")
)

check(
    "Photograph filename suffix is correct",
    "_with_photos.pdf" in photo_response.headers.get(
        "content-disposition", ""
    )
)

check(
    "Exactly two photographs included",
    count_images(photo_response.content) == 2
)

check(
    "Photograph report is larger",
    len(photo_response.content) > len(response.content)
)

false_response = httpx.get(
    EXPORT_URL,
    params={"include_photos": "false"},
    timeout=60
)

check(
    "Explicit false photograph setting works",
    false_response.status_code == 200
    and count_images(false_response.content) == 0
)


# ==========================================================
# GROUP 3: INVALID REQUESTS
# ==========================================================

print("\nGROUP 3: Invalid Requests")

for invalid_id in ["0", "-1", "abc"]:

    invalid_response = httpx.get(
        f"{BASE_URL}/ranking-history/"
        f"{invalid_id}/export/pdf",
        timeout=15
    )

    check(
        f"Invalid session ID {invalid_id} returns 422",
        invalid_response.status_code == 422
    )

missing_response = httpx.get(
    f"{BASE_URL}/ranking-history/999999999/export/pdf",
    timeout=15
)

check(
    "Missing session returns HTTP 404",
    missing_response.status_code == 404
)

deleted_response = httpx.get(
    f"{BASE_URL}/ranking-history/36/export/pdf",
    timeout=15
)

check(
    "Deleted session returns HTTP 404",
    deleted_response.status_code == 404
)

invalid_boolean = httpx.get(
    EXPORT_URL,
    params={"include_photos": "invalid"},
    timeout=15
)

check(
    "Invalid photograph parameter returns 422",
    invalid_boolean.status_code == 422
)


# ==========================================================
# GROUP 4: ERROR HANDLING
# ==========================================================

print("\nGROUP 4: Error Handling")

client = TestClient(app)

with patch(
    "backend.report_routes.get_ranking_session",
    side_effect=RuntimeError("Simulated database error")
):

    error_response = client.get(
        "/ranking-history/34/export/pdf"
    )

    check(
        "Database failure returns HTTP 503",
        error_response.status_code == 503
    )

    check(
        "Internal database error is not exposed",
        "Simulated database error"
        not in error_response.text
    )

with patch(
    "backend.report_routes.generate_pdf_report",
    side_effect=RuntimeError("Simulated PDF error")
):

    error_response = client.get(
        "/ranking-history/34/export/pdf"
    )

    check(
        "PDF generation failure returns HTTP 500",
        error_response.status_code == 500
    )

    check(
        "Internal PDF error is not exposed",
        "Simulated PDF error"
        not in error_response.text
    )

with patch(
    "backend.report_routes.generate_pdf_report",
    return_value=b"invalid document"
):

    error_response = client.get(
        "/ranking-history/34/export/pdf"
    )

    check(
        "Invalid generated document rejected",
        error_response.status_code == 500
    )

client.close()


# ==========================================================
# GROUP 5: EXISTING FUNCTIONALITY
# ==========================================================

print("\nGROUP 5: Existing Functionality")

for endpoint in [
    "/health",
    "/dashboard-stats",
    "/ranking-history/34",
    "/candidates/101",
    "/candidates/101/photo",
]:

    existing_response = httpx.get(
        BASE_URL + endpoint,
        timeout=15
    )

    check(
        f"Existing endpoint {endpoint} remains functional",
        existing_response.status_code == 200
    )


# ==========================================================
# GROUP 6: DATABASE INTEGRITY
# ==========================================================

print("\nGROUP 6: Database Integrity")

after_counts = get_database_counts()

for table, original_count in before_counts.items():

    check(
        f"{table} count unchanged",
        after_counts[table] == original_count
    )


# ==========================================================
# FINAL SUMMARY
# ==========================================================

print("\n" + "=" * 60)

print("Total tests:", len(results))
print("Passed:", sum(results))
print("Failed:", len(results) - sum(results))

if all(results):

    print("ALL PDF EXPORT ENDPOINT TESTS PASSED")

else:

    print("PDF EXPORT ENDPOINT TESTS FAILED")

raise SystemExit(
    0 if all(results) else 1
)
