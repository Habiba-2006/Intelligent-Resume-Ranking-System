
import csv
import httpx

from copy import deepcopy
from io import StringIO
from unittest.mock import patch

from backend.csv_report_service import (
    CSV_HEADERS,
    generate_csv_report,
    safe_csv_text,
    csv_number,
    csv_integer,
    csv_score,
)


results = []


def check(description, condition):

    passed = bool(condition)

    results.append(passed)

    print(
        f"{'PASS' if passed else 'FAIL'}: "
        f"{description}"
    )


def read_csv(content):

    reader = csv.DictReader(
        StringIO(
            content.decode("utf-8-sig"),
            newline=""
        )
    )

    rows = list(reader)

    return reader.fieldnames, rows


response = httpx.get(
    "http://127.0.0.1:8000/ranking-history/34",
    timeout=30
)

response.raise_for_status()

session = response.json()

original_session = deepcopy(session)

print("\nCSV REPORT GENERATION TESTS")
print("=" * 60)


# ==========================================================
# GROUP 1: STANDARD CSV REPORT
# ==========================================================

print("\nGROUP 1: Standard CSV Report")

content = generate_csv_report(session)

headers, rows = read_csv(content)

check(
    "CSV returns bytes",
    isinstance(content, bytes)
)

check(
    "UTF-8 BOM present",
    content.startswith(b"\xef\xbb\xbf")
)

check(
    "Exactly 27 columns",
    len(headers) == 27
)

check(
    "Correct header order",
    headers == CSV_HEADERS
)

check(
    "Exactly three candidate records",
    len(rows) == 3
)

check(
    "Every row contains all columns",
    all(
        len(row) == 27
        and None not in row
        and None not in row.values()
        for row in rows
    )
)

check(
    "Correct session IDs",
    all(row["Session ID"] == "34" for row in rows)
)

check(
    "Correct job titles",
    all(
        row["Job Title"] == "Photograph Integration Test"
        for row in rows
    )
)

check(
    "Correct candidate IDs",
    [row["Candidate ID"] for row in rows]
    == ["101", "102", "103"]
)

check(
    "Correct candidate names",
    [row["Candidate Name"] for row in rows]
    == ["Ayesha Khan", "Ahmed Raza", "Sara Malik"]
)

check(
    "Correct ranks",
    [row["Rank"] for row in rows]
    == ["1", "2", "3"]
)

check(
    "Correct numeric scores",
    [float(row["Overall Score (%)"]) for row in rows]
    == [100, 75, 50]
)

check(
    "All candidates shortlisted",
    all(row["Shortlisted"] == "Yes" for row in rows)
)

check(
    "Correct skills scores",
    [row["Skills Score (%)"] for row in rows]
    == ["100", "75", "50"]
)

inactive_categories = [
    "Experience Score (%)",
    "Education Score (%)",
    "Projects Score (%)",
    "Certifications Score (%)",
    "Additional Requirements Score (%)",
]

check(
    "Inactive category scores are N/A",
    all(
        row[category] == "N/A"
        for row in rows
        for category in inactive_categories
    )
)

check(
    "Correct reported experience",
    [row["Experience (Years)"] for row in rows]
    == ["3", "2", "1"]
)

check(
    "Correct missing skills",
    [row["Missing Skills"] for row in rows]
    == ["None", "FastAPI", "Git, FastAPI"]
)

check(
    "Correct matched skill counts",
    [row["Skills Matched"] for row in rows]
    == ["4", "3", "2"]
)

check(
    "Correct required skill counts",
    all(row["Skills Required"] == "4" for row in rows)
)

check(
    "Candidate education preserved",
    all(row["Education"] == "Bachelor" for row in rows)
)

check(
    "Candidate projects preserved",
    all(
        row["Projects"] == "Inventory Management API"
        for row in rows
    )
)

check(
    "Candidate certifications preserved",
    all(
        row["Certifications"] == "Python Certification"
        for row in rows
    )
)

check(
    "Additional qualifications preserved",
    all(
        row["Additional Qualifications"]
        == "Communication, Teamwork"
        for row in rows
    )
)

check(
    "Review requirements preserved",
    all(row["Review Required"] == "Yes" for row in rows)
)

check(
    "Verification warnings preserved",
    all(
        "resume claim" in row["Verification Warnings"]
        for row in rows
    )
)

check(
    "No photograph or contact columns",
    not any(
        word in header.lower()
        for header in headers
        for word in ["photo", "email", "phone"]
    )
)

check(
    "Original session remains unchanged",
    session == original_session
)


# ==========================================================
# GROUP 2: SHORTLIST AND TIED RANKS
# ==========================================================

print("\nGROUP 2: Shortlist and Tied Ranks")

limited = deepcopy(session)

limited["ranking"]["topCandidates"] = (
    limited["ranking"]["fullRanking"][:1]
)

_, limited_rows = read_csv(
    generate_csv_report(limited)
)

check(
    "Top K limit does not remove other candidates",
    len(limited_rows) == 3
)

check(
    "Correct limited shortlist",
    [row["Shortlisted"] for row in limited_rows]
    == ["Yes", "No", "No"]
)

tied = deepcopy(session)

tied_candidates = tied["ranking"]["fullRanking"]

tied_candidates[1]["rank"] = 1
tied_candidates[1]["score"] = 100

tied_candidates[2]["rank"] = 2

tied["ranking"]["topCandidates"] = (
    tied_candidates[:1]
)

_, tied_rows = read_csv(
    generate_csv_report(tied)
)

check(
    "Tied ranks preserved",
    [row["Rank"] for row in tied_rows]
    == ["1", "1", "2"]
)

check(
    "Equal scores preserved",
    [row["Overall Score (%)"] for row in tied_rows]
    == ["100", "100", "50"]
)

check(
    "Shortlist follows candidate IDs rather than rank",
    [row["Shortlisted"] for row in tied_rows]
    == ["Yes", "No", "No"]
)

no_shortlist = deepcopy(session)

no_shortlist["ranking"]["topCandidates"] = []

_, no_shortlist_rows = read_csv(
    generate_csv_report(no_shortlist)
)

check(
    "Empty shortlist supported",
    all(
        row["Shortlisted"] == "No"
        for row in no_shortlist_rows
    )
)


# ==========================================================
# GROUP 3: MISSING INFORMATION
# ==========================================================

print("\nGROUP 3: Missing Information")

unknown = deepcopy(session)

unknown["rankingProvisional"] = True

metadata = unknown["ranking"]["fullRanking"][0][
    "resumeMetadata"
]

metadata["experienceUnknown"] = True
metadata["originalExperience"] = None
metadata["requiresExperienceVerification"] = True

_, unknown_rows = read_csv(
    generate_csv_report(unknown)
)

check(
    "Unknown experience is not reported as zero",
    unknown_rows[0]["Experience (Years)"] == "Unknown"
)

check(
    "Unknown experience requires review",
    unknown_rows[0]["Review Required"] == "Yes"
)

check(
    "Experience verification warning included",
    "Experience requires recruiter verification"
    in unknown_rows[0]["Verification Warnings"]
)

check(
    "Provisional ranking status preserved",
    all(
        row["Ranking Provisional"] == "Yes"
        for row in unknown_rows
    )
)

missing_metadata = deepcopy(session)

missing_metadata["ranking"]["fullRanking"][0].pop(
    "resumeMetadata",
    None
)

_, missing_rows = read_csv(
    generate_csv_report(missing_metadata)
)

check(
    "Missing metadata handled safely",
    missing_rows[0]["Experience (Years)"] == "Unknown"
)

check(
    "Missing metadata warning included",
    "Verification metadata is unavailable"
    in missing_rows[0]["Verification Warnings"]
)

with patch(
    "backend.csv_report_service.load_candidate_profile",
    return_value=None
):

    _, missing_profile_rows = read_csv(
        generate_csv_report(session)
    )

    check(
        "Missing candidate profile handled",
        missing_profile_rows[0]["Extracted Skills"]
        == "Not available"
    )

    check(
        "Missing profile requires review",
        missing_profile_rows[0]["Review Required"]
        == "Yes"
    )


# ==========================================================
# GROUP 4: CSV FORMULA INJECTION
# ==========================================================

print("\nGROUP 4: Formula Injection Protection")

dangerous_values = [
    "=1+1",
    "+1+1",
    "-1+1",
    "@SUM(1,2)",
    "   =1+1",
    "\t=1+1",
    "\r=1+1",
    "\n=1+1",
    "\ufeff=1+1",
    "\u200b=1+1",
    "\uff1d1+1",
]

for value in dangerous_values:

    check(
        f"Unsafe text neutralized: {value!r}",
        safe_csv_text(value).startswith("'")
    )

check(
    "Normal text remains unchanged",
    safe_csv_text("Python Developer")
    == "Python Developer"
)

check(
    "Ordinary punctuation preserved",
    safe_csv_text("C++ Developer")
    == "C++ Developer"
)

unsafe_session = deepcopy(session)

unsafe_session["jobTitle"] = "=1+1"

unsafe_session["ranking"]["fullRanking"][0][
    "name"
] = "@SUM(1,2)"

_, unsafe_rows = read_csv(
    generate_csv_report(unsafe_session)
)

check(
    "Unsafe job title protected in actual CSV",
    unsafe_rows[0]["Job Title"] == "'=1+1"
)

check(
    "Unsafe candidate name protected in actual CSV",
    unsafe_rows[0]["Candidate Name"] == "'@SUM(1,2)"
)


# ==========================================================
# GROUP 5: EDGE CASES
# ==========================================================

print("\nGROUP 5: Edge Cases")

empty = deepcopy(session)

empty["ranking"]["fullRanking"] = []
empty["ranking"]["topCandidates"] = []

empty_headers, empty_rows = read_csv(
    generate_csv_report(empty)
)

check(
    "Empty ranking retains all headers",
    empty_headers == CSV_HEADERS
)

check(
    "Empty ranking contains zero candidate rows",
    len(empty_rows) == 0
)

single = deepcopy(session)

single["ranking"]["fullRanking"] = (
    single["ranking"]["fullRanking"][:1]
)

single["ranking"]["topCandidates"] = (
    single["ranking"]["fullRanking"]
)

_, single_rows = read_csv(
    generate_csv_report(single)
)

check(
    "Single candidate ranking supported",
    len(single_rows) == 1
)

special = deepcopy(session)

special_name = 'عائشہ خان, "Developer"\n测试'

special["ranking"]["fullRanking"][0][
    "name"
] = special_name

_, special_rows = read_csv(
    generate_csv_report(special)
)

check(
    "Unicode names preserved",
    special_rows[0]["Candidate Name"] == special_name
)

check(
    "Commas, quotes and newlines preserve row structure",
    len(special_rows) == 3
    and all(
        len(row) == 27
        and None not in row
        for row in special_rows
    )
)

long_session = deepcopy(session)

long_name = "Candidate " + ("LongName" * 500)

long_session["ranking"]["fullRanking"][0][
    "name"
] = long_name

_, long_rows = read_csv(
    generate_csv_report(long_session)
)

check(
    "Long candidate names preserved",
    long_rows[0]["Candidate Name"] == long_name
)


# ==========================================================
# GROUP 6: NUMERIC HELPERS
# ==========================================================

print("\nGROUP 6: Numeric Helpers")

check(
    "Zero score preserved",
    csv_score(0) == 0
)

check(
    "Decimal score preserved",
    csv_score(76.25) == 76.25
)

check(
    "Negative score becomes N/A",
    csv_score(-1) == "N/A"
)

check(
    "Missing score becomes N/A",
    csv_score(None) == "N/A"
)

check(
    "Score above 100 rejected",
    csv_score(101) == "N/A"
)

check(
    "NaN rejected",
    csv_number(float("nan")) == "N/A"
)

check(
    "Infinity rejected",
    csv_number(float("inf")) == "N/A"
)

check(
    "Boolean rejected as number",
    csv_number(True) == "N/A"
)

check(
    "Integer value preserved",
    csv_integer(101) == 101
)

check(
    "Fractional integer rejected",
    csv_integer(1.5) == "N/A"
)


# ==========================================================
# FINAL SUMMARY
# ==========================================================

print("\n" + "=" * 60)

print("Total tests:", len(results))
print("Passed:", sum(results))
print("Failed:", len(results) - sum(results))

if all(results):

    print("ALL CSV REPORT TESTS PASSED")

else:

    print("CSV REPORT TESTS FAILED")

raise SystemExit(
    0 if all(results) else 1
)
