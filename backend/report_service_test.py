
from copy import deepcopy
from io import BytesIO
from unittest.mock import patch

import httpx

from pypdf import PdfReader
from backend.report_service import (
    generate_pdf_report,
    format_score,
    requires_review,
)

BASE_URL = "http://127.0.0.1:8000"

results = []


def check(description, condition):

    passed = bool(condition)

    results.append(passed)

    print(
        f"{'PASS' if passed else 'FAIL'}: "
        f"{description}"
    )


def read_pdf(pdf_bytes):

    reader = PdfReader(BytesIO(pdf_bytes))

    text = "\n".join(
        page.extract_text() or ""
        for page in reader.pages
    )

    image_count = sum(
        len(page.images)
        for page in reader.pages
    )

    return reader, text, image_count


response = httpx.get(
    f"{BASE_URL}/ranking-history/34",
    timeout=15
)

response.raise_for_status()

session = response.json()

original_session = deepcopy(session)

print("\nPDF REPORT AUTOMATED TESTS")
print("=" * 60)


# ==========================================================
# TEST GROUP 1: STANDARD PDF REPORT
# ==========================================================

print("\nGROUP 1: Standard PDF Report")

pdf_bytes = generate_pdf_report(session)

reader, text, images = read_pdf(pdf_bytes)

check(
    "PDF signature is valid",
    pdf_bytes.startswith(b"%PDF-")
)

check(
    "PDF contains readable pages",
    len(reader.pages) > 0
)

check(
    "ResumeRank branding is present",
    "ResumeRank" in text
)

check(
    "Correct job title",
    session["jobTitle"] in text
)

check(
    "Correct session ID",
    "Ranking Session: 34" in text
)

check(
    "Correct average score",
    "75%" in text
)

check(
    "Correct highest score",
    "100%" in text
)

check(
    "All candidate names included",
    all(
        candidate["name"] in text
        for candidate in session["ranking"]["fullRanking"]
    )
)

check(
    "All three candidate scores included",
    all(
        score in text
        for score in ["100%", "75%", "50%"]
    )
)

check(
    "Non-applicable categories display N/A",
    "N/A" in text and "-1%" not in text
)

check(
    "Extracted education included",
    "Extracted Education: Bachelor" in text
)

check(
    "Extracted projects included",
    "Inventory Management API" in text
)

check(
    "Extracted certifications included",
    "Python Certification" in text
)

check(
    "Additional qualifications included",
    "Communication, Teamwork" in text
)

check(
    "Matched skills included",
    "Matched Skills:" in text
)

check(
    "Missing skills included",
    "Missing Skills:" in text
)

check(
    "Verification warnings included",
    "Verification Warnings" in text
)

check(
    "Ranking consistency included",
    "Verified - ranking methods agree" in text
)

check(
    "Duplicate ranking tables avoided",
    "Candidate Ranking - All Selected" in text
    and "Complete Candidate Ranking" not in text
)

check(
    "Photographs excluded by default",
    images == 0
)

check(
    "Confidentiality footer on every page",
    all(
        "Confidential recruitment report"
        in (page.extract_text() or "")
        for page in reader.pages
    )
)

check(
    "Every page contains page numbering",
    all(
        f"Page {index}" in (page.extract_text() or "")
        for index, page in enumerate(reader.pages, 1)
    )
)


# ==========================================================
# TEST GROUP 2: PHOTOGRAPH ENABLED REPORT
# ==========================================================

print("\nGROUP 2: Photograph Enabled Report")

photo_pdf = generate_pdf_report(
    session,
    include_photos=True
)

photo_reader, photo_text, photo_images = read_pdf(
    photo_pdf
)

check(
    "Photograph-enabled PDF is valid",
    photo_pdf.startswith(b"%PDF-")
)

check(
    "Exactly two photographs embedded",
    photo_images == 2
)

check(
    "Unverified photograph labels included",
    photo_text.count("Unverified resume image") == 2
)

check(
    "Photograph-enabled report is larger",
    len(photo_pdf) > len(pdf_bytes)
)

check(
    "All candidate scores preserved",
    all(
        score in photo_text
        for score in ["100%", "75%", "50%"]
    )
)

check(
    "Original ranking data remains unchanged",
    session == original_session
)


# ==========================================================
# TEST GROUP 3: TOP K AND TIED RANKS
# ==========================================================

print("\nGROUP 3: Top K and Tied Ranks")

limited_session = deepcopy(session)

limited_session["topK"] = 1
limited_session["effectiveTopK"] = 1

limited_session["ranking"]["topCandidates"] = (
    limited_session["ranking"]["fullRanking"][:1]
)

_, limited_text, _ = read_pdf(
    generate_pdf_report(limited_session)
)

check(
    "Limited Top K has a separate top candidates section",
    "Top Candidates\n" in limited_text
)

check(
    "Limited Top K preserves complete ranking",
    "Complete Candidate Ranking" in limited_text
)

check(
    "Correct number of selected candidates",
    "Top Candidates Selected: 1" in limited_text
)

tied_session = deepcopy(session)

candidates = tied_session["ranking"]["fullRanking"]

candidates[1]["rank"] = 1
candidates[1]["score"] = 100.0
candidates[1]["breakdown"]["skills"] = 100.0
candidates[1]["skillAnalysis"] = deepcopy(
    candidates[0]["skillAnalysis"]
)
candidates[2]["rank"] = 2

tied_session["ranking"]["topCandidates"] = deepcopy(
    candidates
)

_, tied_text, _ = read_pdf(
    generate_pdf_report(tied_session)
)

check(
    "Tied-rank explanation included",
    "dense ranking" in tied_text
)

check(
    "Equal ranks displayed",
    "Rank #1 - Ayesha Khan" in tied_text
    and "Rank #1 - Ahmed Raza" in tied_text
)

check(
    "Dense ranking displayed",
    "Rank #2 - Sara Malik" in tied_text
)


# ==========================================================
# TEST GROUP 4: WARNINGS AND FALLBACK
# ==========================================================

print("\nGROUP 4: Warnings and Fallback")

warning_session = deepcopy(session)

warning_session["rankingProvisional"] = True

warning_session["ranking"]["rankingConsistent"] = False

warning_session["aiSummary"]["fallbackResumes"] = 2

metadata = warning_session["ranking"][
    "fullRanking"
][0]["resumeMetadata"]

metadata["experienceUnknown"] = True
metadata["originalExperience"] = None
metadata["requiresExperienceVerification"] = True

_, warning_text, _ = read_pdf(
    generate_pdf_report(warning_session)
)

check(
    "Provisional ranking warning included",
    "PROVISIONAL RANKING" in warning_text
)

check(
    "AI fallback warning included",
    "Fallback processing was used" in warning_text
)

check(
    "Ranking inconsistency warning included",
    "ranking methods disagree" in warning_text
)

check(
    "Unknown experience correctly displayed",
    "Unknown - verification required" in warning_text
)

check(
    "Experience verification warning included",
    "Experience requires recruiter verification"
    in warning_text
)


# ==========================================================
# TEST GROUP 5: EDGE CASES
# ==========================================================

print("\nGROUP 5: Edge Cases")

empty_session = deepcopy(session)

empty_session["ranking"]["fullRanking"] = []
empty_session["ranking"]["topCandidates"] = []
empty_session["ranking"]["totalCandidates"] = 0
empty_session["uploadedResumes"] = 0

empty_pdf = generate_pdf_report(empty_session)

_, empty_text, _ = read_pdf(empty_pdf)

check(
    "Empty candidate list produces valid PDF",
    empty_pdf.startswith(b"%PDF-")
)

check(
    "Empty candidate list handled correctly",
    "No candidates available" in empty_text
)

single_session = deepcopy(session)

single_session["ranking"]["fullRanking"] = (
    single_session["ranking"]["fullRanking"][:1]
)

single_session["ranking"]["topCandidates"] = deepcopy(
    single_session["ranking"]["fullRanking"]
)

single_session["ranking"]["totalCandidates"] = 1
single_session["uploadedResumes"] = 1

_, single_text, _ = read_pdf(
    generate_pdf_report(single_session)
)

check(
    "Single candidate report works",
    "Ayesha Khan" in single_text
    and "Ahmed Raza" not in single_text
)

long_session = deepcopy(session)

long_candidate = long_session["ranking"][
    "fullRanking"
][0]

long_candidate["name"] = "Candidate " + "LongName" * 30

long_candidate["resumeMetadata"]["filename"] = (
    "resume_" + "long_filename_" * 30 + ".pdf"
)

long_candidate["resumeMetadata"]["warnings"].append(
    "Additional verification information. " * 150
)

long_session["ranking"]["topCandidates"] = deepcopy(
    long_session["ranking"]["fullRanking"]
)

long_pdf = generate_pdf_report(long_session)

check(
    "Long names, filenames and warnings handled",
    long_pdf.startswith(b"%PDF-")
    and len(PdfReader(BytesIO(long_pdf)).pages) > 0
)

special_session = deepcopy(session)

special_session["jobTitle"] = (
    "Research & Development <Engineer>"
)

_, special_text, _ = read_pdf(
    generate_pdf_report(special_session)
)

check(
    "Special characters safely rendered",
    "Research & Development <Engineer>" in special_text
)

with patch(
    "backend.report_service.get_candidate_details",
    return_value=None
):

    _, missing_text, _ = read_pdf(
        generate_pdf_report(session)
    )

    check(
        "Missing candidate profile handled",
        "profile information is unavailable"
        in " ".join(missing_text.split())
    )

with patch(
    "backend.report_service.get_candidate_photo",
    return_value=None
):

    _, _, missing_images = read_pdf(
        generate_pdf_report(
            session,
            include_photos=True
        )
    )

    check(
        "Missing photograph handled gracefully",
        missing_images == 0
    )


# ==========================================================
# TEST GROUP 6: FORMATTING HELPERS
# ==========================================================

print("\nGROUP 6: Formatting Helpers")

check(
    "Negative score displays N/A",
    format_score(-1) == "N/A"
)

check(
    "Missing score displays N/A",
    format_score(None) == "N/A"
)

check(
    "Zero score displays correctly",
    format_score(0) == "0%"
)

check(
    "Decimal score displays correctly",
    format_score(76.25) == "76.25%"
)

check(
    "Missing metadata requires review",
    requires_review({}) is True
)

check(
    "Candidate warnings require review",
    requires_review(
        session["ranking"]["fullRanking"][0]
    ) is True
)


# ==========================================================
# FINAL SUMMARY
# ==========================================================

print("\n" + "=" * 60)
print("Total tests:", len(results))
print("Passed:", sum(results))
print("Failed:", len(results) - sum(results))

if all(results):

    print("ALL PDF REPORT TESTS PASSED")

else:

    print("PDF REPORT TESTS FAILED")

raise SystemExit(
    0 if all(results) else 1
)
