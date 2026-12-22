
import re
import calendar
from datetime import date


# ==========================================
# MONTH AND DATE CONFIGURATION
# ==========================================

MONTH_LOOKUP = {
    "jan": 1, "feb": 2, "mar": 3,
    "apr": 4, "may": 5, "jun": 6,
    "jul": 7, "aug": 8, "sep": 9,
    "oct": 10, "nov": 11, "dec": 12
}


MONTH_PATTERN = (
    r"Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|"
    r"Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|"
    r"Aug(?:ust)?|Sep(?:t(?:ember)?)?|"
    r"Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?"
)


DATE_TOKEN = (
    rf"(?:{MONTH_PATTERN})\.?\s+\d{{4}}"
    r"|\d{4}[-/]\d{1,2}(?!\d)"
    r"|\d{1,2}/\d{4}"
    r"|\d{4}"
)


CURRENT_DATE_PATTERN = (
    r"Present|Current|Now|Ongoing|Today"
)


DATE_RANGE_PATTERN = re.compile(
    rf"(?<!\w)({DATE_TOKEN})\s*"
    rf"(?:-|–|—|\bto\b|\buntil\b)\s*"
    rf"({DATE_TOKEN}|{CURRENT_DATE_PATTERN})"
    rf"(?!\w)",
    re.IGNORECASE
)


# ==========================================
# EXPERIENCE DURATION PATTERNS
# ==========================================

NUMBER = r"\d+(?:\.\d+)?"

YEAR_UNIT = r"(?:years?|yrs?)"

MONTH_UNIT = r"(?:months?|mos?)"


DURATION_PATTERN = (
    rf"(?:"
    rf"{NUMBER}\+?\s*{YEAR_UNIT}"
    rf"(?:\s*(?:and|,)?\s*"
    rf"{NUMBER}\s*{MONTH_UNIT})?"
    rf"|{NUMBER}\+?\s*{MONTH_UNIT}"
    rf")"
)


CLAIM_PATTERNS = [
    re.compile(
        rf"(?<![\d.])({DURATION_PATTERN})"
        rf"\s+(?:of\s+)?"
        rf"(?:(?:professional|work|working|"
        rf"industry|employment|relevant|"
        rf"practical|hands-on|total)\s+)*"
        rf"experience\b",
        re.IGNORECASE
    ),

    re.compile(
        rf"\b(?:(?:total|professional|work)\s+)?"
        rf"experience\s*:\s*"
        rf"(?:about\s+|approximately\s+|"
        rf"over\s+|more\s+than\s+|"
        rf"at\s+least\s+)?"
        rf"({DURATION_PATTERN})",
        re.IGNORECASE
    ),

    re.compile(
        rf"\b(?:have|has|with|possess)\s+"
        rf"({DURATION_PATTERN})"
        rf"\s+(?:of\s+)?experience\b",
        re.IGNORECASE
    )
]


ZERO_EXPERIENCE_PATTERN = re.compile(
    r"\b(?:"
    r"no\s+(?:(?:prior|previous|professional|"
    r"work|working|employment|industry)\s+)*"
    r"experience"
    r"|zero\s+(?:work\s+|professional\s+)?experience"
    r"|without\s+(?:work\s+|professional\s+)?experience"
    r"|(?:work\s+|professional\s+)?experience"
    r"\s*:\s*(?:none|nil|no\s+experience)"
    r")\b",
    re.IGNORECASE
)


# ==========================================
# DATE TOKEN PARSING
# ==========================================

def parse_date_token(token, is_end=False):

    token = token.strip().replace(".", "")

    precision = "month"

    # Year-only date.
    if re.fullmatch(r"\d{4}", token):

        year = int(token)

        # Conservative boundary assumptions.
        month = 1 if is_end else 12

        precision = "year"

    # MM/YYYY.
    elif re.fullmatch(r"\d{1,2}/\d{4}", token):

        month_text, year_text = token.split("/")

        month = int(month_text)
        year = int(year_text)

    # YYYY-MM or YYYY/MM.
    elif re.fullmatch(r"\d{4}[-/]\d{1,2}", token):

        year_text, month_text = re.split(
            r"[-/]",
            token
        )

        year = int(year_text)
        month = int(month_text)

    # Month name followed by year.
    else:

        match = re.fullmatch(
            rf"({MONTH_PATTERN})\s+(\d{{4}})",
            token,
            re.IGNORECASE
        )

        if not match:
            return None

        month = MONTH_LOOKUP[
            match.group(1)[:3].lower()
        ]

        year = int(match.group(2))

    if not 1900 <= year <= 2100:
        return None

    if not 1 <= month <= 12:
        return None

    if precision == "year":

        day = 1 if is_end else 31

    else:

        day = (
            calendar.monthrange(year, month)[1]
            if is_end else 1
        )

    return {
        "date": date(year, month, day),
        "precision": precision
    }


# ==========================================
# EMPLOYMENT INTERVAL EXTRACTION
# ==========================================

def extract_employment_intervals(
    experience_text,
    today=None
):

    today = today or date.today()

    intervals = []
    warnings = []

    for match in DATE_RANGE_PATTERN.finditer(
        experience_text
    ):

        start_token = match.group(1)
        end_token = match.group(2)

        start_result = parse_date_token(
            start_token,
            is_end=False
        )

        if re.fullmatch(
            CURRENT_DATE_PATTERN,
            end_token,
            re.IGNORECASE
        ):

            end_result = {
                "date": today,
                "precision": "day"
            }

        else:

            end_result = parse_date_token(
                end_token,
                is_end=True
            )

        if start_result is None or end_result is None:

            warnings.append(
                "An invalid employment date range "
                "was excluded."
            )

            continue

        start_date = start_result["date"]
        end_date = end_result["date"]

        year_only = (
            start_result["precision"] == "year"
            or end_result["precision"] == "year"
        )

        if year_only:

            warnings.append(
                "Year-only employment dates were "
                "estimated conservatively. Exact "
                "employment months require verification."
            )

        # Exclude employment starting in a future year
        # or a future explicitly specified month.
        if start_date > today:

            if (
                start_result["precision"] == "year"
                and start_date.year == today.year
            ):

                warnings.append(
                    "An employment start date lacks "
                    "sufficient detail for calculation."
                )

            else:

                warnings.append(
                    "A future employment start date "
                    "was excluded."
                )

            continue

        # Future employment must not increase experience.
        if end_date > today:

            end_date = today

            warnings.append(
                "A future employment end date was "
                "limited to the current date."
            )

        if end_date < start_date:

            warnings.append(
                "An employment date range could not "
                "be reliably calculated."
            )

            continue

        # Ordinal intervals use an exclusive end.
        # This simplifies merging and counting days.
        start_ordinal = start_date.toordinal()

        end_ordinal = end_date.toordinal()

        if end_result["precision"] != "year":
            end_ordinal += 1

        if end_ordinal <= start_ordinal:
            continue

        intervals.append({
            "start": start_ordinal,
            "end": end_ordinal,
            "yearOnly": year_only
        })

    return {
        "intervals": intervals,
        "warnings": list(dict.fromkeys(warnings))
    }


# ==========================================
# MERGE OVERLAPPING EMPLOYMENT INTERVALS
# ==========================================

def merge_employment_intervals(intervals):

    if not intervals:
        return []

    sorted_intervals = sorted(
        intervals,
        key=lambda item: (
            item["start"],
            item["end"]
        )
    )

    merged = []

    for interval in sorted_intervals:

        start = interval["start"]
        end = interval["end"]

        if not merged or start > merged[-1][1]:

            merged.append([start, end])

        else:

            merged[-1][1] = max(
                merged[-1][1],
                end
            )

    return merged


# ==========================================
# CALCULATE EMPLOYMENT EXPERIENCE
# ==========================================

def calculate_employment_experience(
    experience_text,
    today=None
):

    extracted = extract_employment_intervals(
        experience_text,
        today=today
    )

    intervals = extracted["intervals"]

    warnings = list(extracted["warnings"])

    if not intervals:

        return {
            "years": None,
            "intervalCount": 0,
            "mergedIntervalCount": 0,
            "estimated": False,
            "warnings": warnings
        }

    merged = merge_employment_intervals(
        intervals
    )

    total_days = sum(
        end - start
        for start, end in merged
    )

    original_days = sum(
        item["end"] - item["start"]
        for item in intervals
    )

    if original_days > total_days:

        warnings.append(
            "Overlapping employment periods were "
            "counted only once."
        )

    estimated = any(
        item["yearOnly"]
        for item in intervals
    )

    return {
        "years": round(total_days / 365.25, 2),
        "intervalCount": len(intervals),
        "mergedIntervalCount": len(merged),
        "estimated": estimated,
        "warnings": list(dict.fromkeys(warnings))
    }


# ==========================================
# CONVERT CLAIMED DURATION TO YEARS
# ==========================================

def duration_to_years(duration_text):

    year_match = re.search(
        rf"({NUMBER})\+?\s*{YEAR_UNIT}\b",
        duration_text,
        re.IGNORECASE
    )

    month_match = re.search(
        rf"({NUMBER})\+?\s*{MONTH_UNIT}\b",
        duration_text,
        re.IGNORECASE
    )

    years = (
        float(year_match.group(1))
        if year_match else 0.0
    )

    months = (
        float(month_match.group(1))
        if month_match else 0.0
    )

    total = years + months / 12

    # Reject implausibly large duration claims.
    if not 0 <= total <= 80:
        return None

    return round(total, 2)


# ==========================================
# EXPERIENCE CLAIM NEGATION
# ==========================================

def is_negated_claim(text, start):

    prefix = text[max(0, start - 100):start]

    pattern = (
        r"\b(?:"
        r"no"
        r"|not"
        r"|without"
        r"|lack(?:s|ing)?"
        r"|less\s+than"
        r"|do(?:es)?\s+not\s+have"
        r"|never\s+had"
        r")\s*$"
    )

    return bool(
        re.search(
            pattern,
            prefix,
            re.IGNORECASE
        )
    )


# ==========================================
# EXTRACT CLAIMED EXPERIENCE
# ==========================================

def extract_claimed_experience(text):

    claims = []
    warnings = []

    for pattern in CLAIM_PATTERNS:

        for match in pattern.finditer(text):

            if is_negated_claim(
                text,
                match.start()
            ):
                continue

            duration = match.group(1)

            years = duration_to_years(duration)

            if years is None:

                warnings.append(
                    "An implausible experience claim "
                    "was excluded."
                )

                continue

            claims.append(years)

            if (
                "+" in duration
                or re.search(
                    r"\b(?:over|more than|at least)\b",
                    match.group(),
                    re.IGNORECASE
                )
            ):

                warnings.append(
                    "An experience claim specifies "
                    "a minimum duration rather than "
                    "an exact duration."
                )

    # Distinguish overall zero experience from
    # technology-specific or role-specific negation.
    explicit_zero = False

    for match in ZERO_EXPERIENCE_PATTERN.finditer(text):

        suffix = text[match.end():]

        specific_experience_pattern = (
            r"^[ \t]*(?:"
            r"with"
            r"|in"
            r"|using"
            r"|working"
            r"|developing"
            r"|managing"
            r"|handling"
            r"|as"
            r"|on"
            r"|of"
            r"|related\s+to"
            r"|specific\s+to"
            r"|required"
            r"|necessary"
            r"|needed"
            r")\b"
        )

        if re.match(
            specific_experience_pattern,
            suffix,
            re.IGNORECASE
        ):
            continue

        explicit_zero = True
        break

    if explicit_zero:

        claims.append(0.0)

    unique_claims = sorted(set(claims))

    if not unique_claims:

        return {
            "years": None,
            "claims": [],
            "warnings": warnings
        }

    if len(unique_claims) > 1:

        warnings.append(
            "Multiple experience durations were "
            "identified. The lowest recognized claim "
            "was selected conservatively."
        )

    return {
        "years": min(unique_claims),
        "claims": unique_claims,
        "warnings": list(dict.fromkeys(warnings))
    }


# ==========================================
# MAIN EXPERIENCE EXTRACTION
# ==========================================

def extract_candidate_experience(
    sections,
    today=None
):

    experience_text = sections.get(
        "experience", ""
    )

    summary_text = sections.get(
        "summary", ""
    )

    header_text = sections.get(
        "header", ""
    )

    calculated_result = (
        calculate_employment_experience(
            experience_text,
            today=today
        )
    )

    claimed_result = extract_claimed_experience(
        header_text
        + "\n"
        + summary_text
        + "\n"
        + experience_text
    )

    calculated = calculated_result["years"]
    claimed = claimed_result["years"]

    warnings = (
        calculated_result["warnings"]
        + claimed_result["warnings"]
    )

    # Prefer recognized employment dates.
    if calculated is not None:

        selected = calculated
        source = "employment_dates"

        if (
            claimed is not None
            and abs(calculated - claimed) > 0.5
        ):

            warnings.append(
                "Claimed experience differs from "
                "employment-date calculation."
            )

    # Use explicit resume claims when dates
    # cannot be reliably calculated.
    elif claimed is not None:

        selected = claimed
        source = "resume_claim"

        warnings.append(
            "Experience is based on a resume claim "
            "without recognized employment dates."
        )

    # Missing information is not zero experience.
    else:

        selected = None
        source = "unknown"

        warnings.append(
            "Could not determine work experience."
        )

    return {
        "years": selected,
        "source": source,
        "claimedYears": claimed,
        "calculatedYears": calculated,
        "warnings": list(dict.fromkeys(warnings))
    }
