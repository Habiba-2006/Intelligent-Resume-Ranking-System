
import re
from datetime import date


# ==========================================
# EDUCATION HIERARCHY
# ==========================================

EDUCATION_LEVELS = {
    "Diploma": 1,
    "Bachelor": 2,
    "Master": 3,
    "PhD": 4
}


# ==========================================
# DEGREE RECOGNITION
# ==========================================

DEGREE_PATTERNS = {
    "PhD": (
        r"\b(?:"
        r"ph\.?\s*d\.?"
        r"|doctorate"
        r"|doctoral(?:\s+degree)?"
        r"|doctor\s+of\s+philosophy"
        r"|dphil"
        r")\b"
    ),

    "Master": (
        r"\b(?:"
        r"master(?:['’]s|s)?"
        r"|m\.?sc\.?"
        r"|m\.?s\.?"
        r"|m\.?a\.?"
        r"|mba|mca|mtech|m\.tech"
        r"|mphil|m\.phil"
        r"|mscs|msit|msse"
        r"|msds|msai|mcom|meng"
        r")\b"
    ),

    "Bachelor": (
        r"\b(?:"
        r"bachelor(?:['’]s|s)?"
        r"|b\.?sc\.?"
        r"|b\.?s\.?"
        r"|b\.?a\.?"
        r"|btech|b\.tech"
        r"|bba|bca|bcom|beng"
        r"|bsit|bscs|bsse"
        r"|bsai|bsds|bscy"
        r"|be|b\.e\."
        r")\b"
    ),

    "Diploma": (
        r"\b(?:"
        r"diploma"
        r"|associate\s+degree"
        r"|associate\s+of\s+science"
        r"|associate\s+of\s+arts"
        r"|higher\s+national\s+diploma"
        r"|hnd|dae"
        r")\b"
    )
}


COMPILED_DEGREE_PATTERNS = {
    level: re.compile(pattern, re.IGNORECASE)
    for level, pattern in DEGREE_PATTERNS.items()
}


# ==========================================
# COMPLETION STATUS PATTERNS
# ==========================================

INCOMPLETE_PATTERN = re.compile(
    r"\b(?:"
    r"currently\s+pursuing"
    r"|pursuing"
    r"|currently\s+studying"
    r"|studying\s+towards?"
    r"|in\s+progress"
    r"|ongoing"
    r"|currently\s+enrolled"
    r"|enrolled"
    r"|not\s+(?:yet\s+)?completed"
    r"|not\s+(?:yet\s+)?graduated"
    r"|incomplete"
    r"|unfinished"
    r"|degree\s+pending"
    r"|graduation\s+pending"
    r"|awaiting\s+graduation"
    r"|expected"
    r"|anticipated"
    r"|present"
    r"|current\s+student"
    r"|undergraduate\s+student"
    r"|graduate\s+student"
    r"|phd\s+candidate"
    r"|semester\s+\d+"
    r"|\d+(?:st|nd|rd|th)\s+semester"
    r"|final[- ]year\s+student"
    r")\b",
    re.IGNORECASE
)


DISCONTINUED_PATTERN = re.compile(
    r"\b(?:"
    r"discontinued"
    r"|withdrawn"
    r"|withdrew"
    r"|dropped\s+out"
    r"|dropout"
    r"|abandoned"
    r"|not\s+awarded"
    r")\b",
    re.IGNORECASE
)


COMPLETED_PATTERN = re.compile(
    r"\b(?:"
    r"completed"
    r"|graduated"
    r"|graduation\s+completed"
    r"|degree\s+awarded"
    r"|awarded"
    r"|conferred"
    r"|successfully\s+completed"
    r"|passed"
    r")\b",
    re.IGNORECASE
)


YEAR_PATTERN = re.compile(
    r"\b(?:19\d{2}|20\d{2})\b"
)


# ==========================================
# TEXT CLEANING
# ==========================================

def clean_education_line(line):

    line = line.strip()

    line = line.lstrip(
        "-*\u2022\u25aa\u25e6\x7f "
    )

    line = re.sub(r"\s+", " ", line)

    return line.strip()


# ==========================================
# DEGREE IDENTIFICATION
# ==========================================

def identify_degrees(text):

    matches = []

    for level, pattern in COMPILED_DEGREE_PATTERNS.items():

        for match in pattern.finditer(text):

            # "be" is a common English word.
            # Only accept uppercase BE as a degree.
            if match.group().casefold() == "be":

                if match.group() != "BE":
                    continue

            matches.append({
                "level": level,
                "start": match.start(),
                "end": match.end(),
                "matchedText": match.group()
            })

    matches.sort(
        key=lambda item: (
            item["start"],
            -(item["end"] - item["start"])
        )
    )

    # Remove overlapping matches.
    filtered = []

    for match in matches:

        if (
            filtered
            and match["start"] < filtered[-1]["end"]
        ):
            continue

        filtered.append(match)

    return filtered


# ==========================================
# EDUCATION ENTRY GROUPING
# ==========================================

def split_education_entries(text):

    entries = []
    current_entry = []

    for raw_line in text.splitlines():

        line = clean_education_line(raw_line)

        if not line:
            continue

        degrees = identify_degrees(line)

        if degrees:

            if current_entry:
                entries.append(
                    " ".join(current_entry)
                )

            current_entry = [line]

        elif current_entry:

            # Attach supporting information such
            # as university, dates and status.
            current_entry.append(line)

    if current_entry:

        entries.append(
            " ".join(current_entry)
        )

    return entries


# ==========================================
# MULTIPLE DEGREES IN ONE ENTRY
# ==========================================

def split_multiple_degrees(entry):

    # Split explicitly separated qualifications.
    parts = re.split(
        r"\s*[;|]\s*"
        r"|\s*,\s*(?="
        r"(?:currently\s+)?"
        r"(?:pursuing|completed|graduated)\b"
        r")",
        entry,
        flags=re.IGNORECASE
    )

    results = []

    for part in parts:

        part = part.strip()

        if not part:
            continue

        if identify_degrees(part):

            results.append(part)

        elif results:

            # Preserve status or date information
            # attached to the preceding degree.
            results[-1] += " " + part

    return results


# ==========================================
# COMPLETION STATUS DETECTION
# ==========================================

def determine_completion_status(text):

    current_year = date.today().year

    years = [
        int(year)
        for year in YEAR_PATTERN.findall(text)
    ]

    # Explicitly negated qualifications.
    for degree in identify_degrees(text):

        prefix = text[:degree["start"]]

        negation_pattern = (
            r"\b(?:"
            r"no"
            r"|without"
            r"|lack(?:s|ing)?"
            r"|do(?:es)?\s+not\s+(?:have|hold|possess)"
            r"|did\s+not\s+(?:obtain|earn|complete)"
            r"|never\s+(?:obtained|earned|completed)"
            r"|not\s+(?:holding|possessing)"
            r")\s+"
            r"(?:(?:a|an|any|the|completed|formal)\s+)*$"
        )

        if re.search(
            negation_pattern,
            prefix,
            re.IGNORECASE
        ):

            return {
                "status": "incomplete",
                "reason": (
                    "Resume explicitly denies "
                    "holding this qualification."
                )
            }

    # Explicitly discontinued qualifications.
    if DISCONTINUED_PATTERN.search(text):

        return {
            "status": "discontinued",
            "reason": "Qualification was discontinued."
        }

    # Explicit ongoing or incomplete qualifications.
    if INCOMPLETE_PATTERN.search(text):

        return {
            "status": "incomplete",
            "reason": "Qualification is ongoing or incomplete."
        }

    # Future dates must not establish completion.
    if years and max(years) > current_year:

        return {
            "status": "incomplete",
            "reason": "Qualification contains a future date."
        }

    # Explicit completion statement.
    if COMPLETED_PATTERN.search(text):

        return {
            "status": "completed",
            "reason": "Resume explicitly states completion."
        }

    # Past date is supporting evidence, but
    # does not independently verify graduation.
    if years and max(years) < current_year:

        return {
            "status": "assumed_completed",
            "reason": "Past education dates suggest completion."
        }

    # Preserve compatibility with resumes that
    # list a qualification without dates.
    return {
        "status": "unverified",
        "reason": "Completion status is not explicitly stated."
    }


# ==========================================
# ANALYZE INDIVIDUAL QUALIFICATIONS
# ==========================================

def analyze_education_entries(text):

    qualifications = []

    grouped_entries = split_education_entries(text)

    for grouped_entry in grouped_entries:

        entries = split_multiple_degrees(
            grouped_entry
        )

        for entry in entries:

            degrees = identify_degrees(entry)

            if not degrees:
                continue

            completion = determine_completion_status(
                entry
            )

            # Multiple degree mentions without clear
            # separation cannot be reliably attributed.
            distinct_levels = {
                degree["level"]
                for degree in degrees
            }

            if len(distinct_levels) > 1:

                completion = {
                    "status": "ambiguous",
                    "reason": (
                        "Multiple degree levels appear "
                        "without clear separation."
                    )
                }

            for level in sorted(
                distinct_levels,
                key=lambda item: EDUCATION_LEVELS[item]
            ):

                qualifications.append({
                    "level": level,
                    "text": entry,
                    "status": completion["status"],
                    "reason": completion["reason"]
                })

    return qualifications


# ==========================================
# MAIN EDUCATION EXTRACTION
# ==========================================

def extract_candidate_education(sections):

    education_text = sections.get(
        "education", ""
    )

    qualifications = analyze_education_entries(
        education_text
    )

    warnings = []
    eligible = []

    for qualification in qualifications:

        level = qualification["level"]
        status = qualification["status"]

        if status in {
            "completed",
            "assumed_completed",
            "unverified"
        }:

            eligible.append(qualification)

        if status == "incomplete":

            warnings.append(
                f"{level} qualification appears ongoing "
                "or incomplete and was excluded from scoring."
            )

        elif status == "discontinued":

            warnings.append(
                f"{level} qualification was discontinued "
                "and was excluded from scoring."
            )

        elif status == "ambiguous":

            warnings.append(
                f"{level} qualification has ambiguous "
                "completion information and was excluded "
                "from scoring."
            )

    selected = None

    if eligible:

        status_priority = {
            "completed": 3,
            "assumed_completed": 2,
            "unverified": 1
        }

        selected = max(
            eligible,
            key=lambda item: (
                EDUCATION_LEVELS[item["level"]],
                status_priority[item["status"]]
            )
        )

    if selected is None:

        education = ""
        completion_status = "unknown"

        if qualifications:

            warnings.append(
                "No eligible completed or presumed "
                "completed qualification could be identified."
            )

        else:

            warnings.append(
                "Education level could not be identified."
            )

    else:

        education = selected["level"]
        completion_status = selected["status"]

        if completion_status == "unverified":

            warnings.append(
                f"{education} completion status is "
                "unverified. Recruiter verification "
                "is recommended."
            )

        elif completion_status == "assumed_completed":

            warnings.append(
                f"{education} completion is inferred "
                "from past education dates. Recruiter "
                "verification is recommended."
            )

    return {
        "education": education,
        "completionStatus": completion_status,
        "requiresVerification": (
            completion_status != "completed"
            or any(
                item["status"] == "ambiguous"
                for item in qualifications
            )
        ),
        "qualifications": qualifications,
        "warnings": list(dict.fromkeys(warnings))
    }
