
import csv
import math
import unicodedata

from io import StringIO

from backend.report_service import (
    get_metadata,
    requires_review,
    format_list,
    load_candidate_profile,
)


# ==========================================================
# CSV COLUMN CONFIGURATION
# ==========================================================

CSV_HEADERS = [
    "Session ID",
    "Job Title",
    "Candidate ID",
    "Rank",
    "Candidate Name",
    "Overall Score (%)",
    "Shortlisted",
    "Skills Score (%)",
    "Experience Score (%)",
    "Education Score (%)",
    "Projects Score (%)",
    "Certifications Score (%)",
    "Additional Requirements Score (%)",
    "Extracted Skills",
    "Matched Skills",
    "Missing Skills",
    "Skills Matched",
    "Skills Required",
    "Experience (Years)",
    "Education",
    "Projects",
    "Certifications",
    "Additional Qualifications",
    "Resume Filename",
    "Review Required",
    "Verification Warnings",
    "Ranking Provisional",
]


# ==========================================================
# CSV FORMULA INJECTION PROTECTION
# ==========================================================

def safe_csv_text(value):

    if value is None:
        return "N/A"

    text = str(value)

    # Normalize for security inspection only.
    # Preserve the original text in the exported file.

    inspected = unicodedata.normalize(
        "NFKC",
        text
    )

    position = 0

    while position < len(inspected):

        character = inspected[position]

        if (
            character.isspace()
            or unicodedata.category(character)
            in {"Cc", "Cf"}
        ):

            position += 1

        else:

            break

    inspected = inspected[position:]

    dangerous_prefixes = (
        "=",
        "+",
        "-",
        "@",
    )

    if (
        inspected.startswith(dangerous_prefixes)
        or text.startswith(("\t", "\r", "\n"))
    ):

        return "'" + text

    return text


# ==========================================================
# NUMERIC FORMATTING
# ==========================================================

def csv_number(value):

    if value is None or isinstance(value, bool):

        return "N/A"

    try:

        number = float(value)

        if not math.isfinite(number):

            return "N/A"

        if number < 0:

            return "N/A"

        if number.is_integer():

            return int(number)

        return number

    except (TypeError, ValueError, OverflowError):

        return "N/A"


def csv_integer(value):

    number = csv_number(value)

    if isinstance(number, int):

        return number

    return "N/A"


def csv_score(value):

    number = csv_number(value)

    if number == "N/A":

        return "N/A"

    if number > 100:

        return "N/A"

    return number


# ==========================================================
# TEXT AND LIST FORMATTING
# ==========================================================

def csv_list(values, empty="None"):

    return safe_csv_text(
        format_list(values, empty)
    )


def csv_yes_no(value):

    return "Yes" if value else "No"


# ==========================================================
# EXPERIENCE FORMATTING
# ==========================================================

def csv_experience(candidate):

    metadata = get_metadata(candidate)

    if (
        metadata.get("experienceUnknown")
        or metadata.get("originalExperience") is None
    ):

        return "Unknown"

    experience = csv_number(
        metadata.get("originalExperience")
    )

    if experience == "N/A":

        return "Unknown"

    return experience


# ==========================================================
# VERIFICATION WARNINGS
# ==========================================================

def csv_verification_warnings(candidate, profile):

    metadata = get_metadata(candidate)

    raw_warnings = metadata.get("warnings") or []

    if isinstance(raw_warnings, str):

        warnings = [raw_warnings]

    else:

        warnings = [
            str(warning)
            for warning in raw_warnings
        ]

    if not metadata:

        warnings.append(
            "Verification metadata is unavailable."
        )

    if csv_experience(candidate) == "Unknown":

        warnings.append(
            "Reported experience is unknown."
        )

    if (
        metadata.get("experienceUnknown")
        or metadata.get("requiresExperienceVerification")
    ):

        warnings.append(
            "Experience requires recruiter verification."
        )

    if not profile:

        warnings.append(
            "Additional candidate profile information "
            "is unavailable."
        )

    # Remove duplicate warnings while preserving order.

    warnings = list(dict.fromkeys(warnings))

    if not warnings:

        return "None"

    return safe_csv_text(
        " | ".join(warnings)
    )


# ==========================================================
# BUILD INDIVIDUAL CANDIDATE ROW
# ==========================================================

def build_candidate_csv_row(
    session,
    candidate,
    shortlisted_ids,
):

    metadata = get_metadata(candidate)

    analysis = candidate.get("skillAnalysis") or {}

    breakdown = candidate.get("breakdown") or {}

    profile = load_candidate_profile(candidate)

    profile_available = bool(profile)

    profile = profile or {}

    candidate_id = candidate.get("id")

    review_required = (
        requires_review(candidate)
        or not profile_available
    )

    profile_empty = (
        "None"
        if profile_available
        else "Not available"
    )

    analysis_available = bool(analysis)

    analysis_empty = (
        "None"
        if analysis_available
        else "Not available"
    )

    return [
        # 1. Session ID
        csv_integer(
            session.get("sessionId")
        ),

        # 2. Job Title
        safe_csv_text(
            session.get("jobTitle")
        ),

        # 3. Candidate ID
        csv_integer(candidate_id),

        # 4. Rank
        csv_integer(
            candidate.get("rank")
        ),

        # 5. Candidate Name
        safe_csv_text(
            candidate.get("name")
        ),

        # 6. Overall Score
        csv_score(
            candidate.get("score")
        ),

        # 7. Shortlisted
        csv_yes_no(
            candidate_id is not None
            and candidate_id in shortlisted_ids
        ),

        # 8. Skills Score
        csv_score(
            breakdown.get("skills")
        ),

        # 9. Experience Score
        csv_score(
            breakdown.get("experience")
        ),

        # 10. Education Score
        csv_score(
            breakdown.get("education")
        ),

        # 11. Projects Score
        csv_score(
            breakdown.get("projects")
        ),

        # 12. Certifications Score
        csv_score(
            breakdown.get("certifications")
        ),

        # 13. Additional Requirements Score
        csv_score(
            breakdown.get("additionalRequirements")
        ),

        # 14. Extracted Skills
        csv_list(
            profile.get("skills"),
            profile_empty,
        ),

        # 15. Matched Skills
        csv_list(
            analysis.get("matchedSkills"),
            analysis_empty,
        ),

        # 16. Missing Skills
        csv_list(
            analysis.get("missingSkills"),
            analysis_empty,
        ),

        # 17. Skills Matched
        csv_integer(
            analysis.get("matchedCount")
        ),

        # 18. Skills Required
        csv_integer(
            analysis.get("requiredCount")
        ),

        # 19. Experience
        csv_experience(candidate),

        # 20. Education
        safe_csv_text(
            profile.get("education")
            or (
                "Not specified"
                if profile_available
                else "Not available"
            )
        ),

        # 21. Projects
        csv_list(
            profile.get("projects"),
            profile_empty,
        ),

        # 22. Certifications
        csv_list(
            profile.get("certifications"),
            profile_empty,
        ),

        # 23. Additional Qualifications
        csv_list(
            profile.get("additionalQualifications"),
            profile_empty,
        ),

        # 24. Resume Filename
        safe_csv_text(
            metadata.get("filename")
        ),

        # 25. Review Required
        csv_yes_no(review_required),

        # 26. Verification Warnings
        csv_verification_warnings(
            candidate,
            profile,
        ),

        # 27. Ranking Provisional
        csv_yes_no(
            session.get("rankingProvisional")
        ),
    ]


# ==========================================================
# MAIN CSV GENERATOR
# ==========================================================

def generate_csv_report(session: dict) -> bytes:

    ranking = session.get("ranking") or {}

    candidates = ranking.get("fullRanking") or []

    top_candidates = ranking.get("topCandidates") or []

    shortlisted_ids = {
        candidate.get("id")
        for candidate in top_candidates
        if candidate.get("id") is not None
    }

    with StringIO(newline="") as buffer:

        writer = csv.writer(
            buffer,
            delimiter=",",
            quoting=csv.QUOTE_MINIMAL,
            lineterminator="\r\n",
        )

        # Always include the column headers.

        writer.writerow(CSV_HEADERS)

        # Preserve the original saved ranking order.

        for candidate in candidates:

            row = build_candidate_csv_row(
                session,
                candidate,
                shortlisted_ids,
            )

            writer.writerow(row)

        csv_content = buffer.getvalue()

    # UTF-8 BOM improves Unicode compatibility
    # when opening CSV files in Microsoft Excel.

    return csv_content.encode("utf-8-sig")
