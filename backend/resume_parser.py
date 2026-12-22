
import re
import calendar
from backend.contact_extractor import extract_contact_information
from datetime import date

from backend.skill_extractor import extract_candidate_skills
from backend.education_extractor import extract_candidate_education
from backend.experience_extractor import extract_candidate_experience


KNOWN_SKILLS = [
    "Python", "Java", "JavaScript", "TypeScript",
    "C++", "C#", "C", "SQL", "HTML", "CSS",
    "React", "Node.js", "Next.js",
    "FastAPI", "Django", "Flask",
    "PostgreSQL", "MySQL", "MongoDB",
    "Docker", "Git", "GitHub", "Postman",
    "AWS", "Azure", ".NET", "ASP.NET Core",
    "REST API", "API Testing", "Database Design",
    "Machine Learning", "TensorFlow", "PyTorch"
]


SECTION_HEADINGS = {
    "summary": [
        "professional summary", "summary",
        "profile", "career objective", "objective",
        "about me", "professional profile",
        "career summary", "personal profile",
        "executive summary", "career profile"
    ],

    "skills": [
        "technical skills", "skills",
        "core competencies", "technologies",
        "technical expertise", "tech stack",
        "technology stack", "technical stack",
        "programming skills", "technical proficiencies",
        "areas of expertise", "professional skills",
        "soft skills", "hard skills",
        "key skills", "skill set",
        "technical competencies",
        "computer skills", "software skills",
        "relevant skills", "key competencies"
    ],

    "experience": [
        "professional experience", "work experience",
        "employment history", "experience",
        "employment", "work history",
        "career history", "work background",
        "relevant experience", "career experience",
        "professional background",
        "professional history", "internship experience",
        "employment experience"
    ],

    "education": [
        "education", "academic qualifications",
        "academic background", "academic credentials",
        "educational background",
        "educational qualifications",
        "education and qualifications",
        "academic history", "qualifications"
    ],

    "projects": [
        "projects", "personal projects",
        "academic projects", "key projects",
        "selected projects", "portfolio projects",
        "major projects", "professional projects",
        "relevant projects", "technical projects"
    ],

    "certifications": [
        "certifications", "certificates",
        "licenses", "professional certifications",
        "professional certificates",
        "licenses and certifications",
        "licenses & certifications",
        "certifications and licenses",
        "certifications & licenses"
    ],

    "additional": [
        "additional qualifications",
        "additional information",
        "other qualifications",
        "achievements", "awards",
        "honors", "honours",
        "awards and achievements",
        "professional development",
        "volunteer experience",
        "volunteering", "publications"
    ],

    "ignored": [
        "references", "referees",
        "contact information", "contact details",
        "personal details", "personal information",
        "hobbies", "interests",
        "hobbies and interests"
    ]
}


FOOTER_PATTERNS = [
    r"^test resume\s*[-:]",
    r"^fictional resume created for",
    r"^all names, organizations, and contact details",
    r"^references available upon request",
    r"^page\s+\d+(?:\s+of\s+\d+)?$"
]


MONTH_LOOKUP = {
    "jan": 1, "feb": 2, "mar": 3,
    "apr": 4, "may": 5, "jun": 6,
    "jul": 7, "aug": 8, "sep": 9,
    "oct": 10, "nov": 11, "dec": 12
}


MONTH_PATTERN = (
    r"Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|"
    r"Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|"
    r"Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|"
    r"Nov(?:ember)?|Dec(?:ember)?"
)


DATE_TOKEN = (
    rf"(?:{MONTH_PATTERN})\.?\s+\d{{4}}"
    r"|\d{1,2}/\d{4}"
    r"|\d{4}"
)


DATE_RANGE_PATTERN = re.compile(
    rf"(?<!\w)({DATE_TOKEN})\s*"
    rf"(?:-|–|—|\bto\b)\s*"
    rf"({DATE_TOKEN}|Present|Current|Now)\b",
    re.IGNORECASE
)


def clean_text(text):
    return re.sub(r"\s+", " ", text).strip()


def is_footer(line):
    normalized = clean_text(line).lower()

    return any(
        re.search(pattern, normalized, re.IGNORECASE)
        for pattern in FOOTER_PATTERNS
    )


def build_heading_lookup():
    lookup = {}

    for section, headings in SECTION_HEADINGS.items():
        for heading in headings:
            lookup[heading.casefold()] = section

    return lookup


HEADING_LOOKUP = build_heading_lookup()


def normalize_heading(text):
    text = text.strip()

    # Remove common heading bullet characters.
    text = text.lstrip(
        "-*\u2022\u25aa\u25e6\u25cf\x7f "
    )

    # Remove numbered heading prefixes.
    text = re.sub(
        r"^\d{1,2}[.)]\s+",
        "",
        text
    )

    # Remove decorative Markdown-style characters.
    text = text.strip("#*_= ")

    # Normalize repeated whitespace.
    text = re.sub(r"\s+", " ", text)

    return text.strip().casefold()


def detect_section_heading(line):
    """
    Return the section name and optional inline content.

    Unknown headings return (None, "").
    """

    cleaned = line.strip().lstrip(
        "-*\u2022\u25aa\u25e6\u25cf\x7f "
    )

    cleaned = re.sub(
        r"^\d{1,2}[.)]\s+",
        "",
        cleaned
    )

    # Standalone headings.
    normalized = normalize_heading(
        cleaned.rstrip(":")
    )

    if normalized in HEADING_LOOKUP:
        return HEADING_LOOKUP[normalized], ""

    # Inline headings separated by a colon
    # or a spaced dash.
    match = re.match(
        r"^(.+?)(?:\s*:\s*|\s+[-\u2013\u2014]\s+)(.*)$",
        cleaned
    )

    if match:
        heading = normalize_heading(match.group(1))
        content = match.group(2).strip()

        if heading in HEADING_LOOKUP:

            # A duration claim is not an employment
            # section heading.
            if heading in {"experience", "work experience",
                           "professional experience"}:

                duration_pattern = (
                    r"^(?:about\s+|approximately\s+|"
                    r"over\s+|more\s+than\s+)?"
                    r"\d+(?:\.\d+)?\+?\s*"
                    r"(?:years?|yrs?|months?|mos?)\b"
                )

                if re.match(
                    duration_pattern,
                    content,
                    re.IGNORECASE
                ):
                    return None, ""

            return HEADING_LOOKUP[heading], content

    return None, ""


def extract_sections(text):
    sections = {"header": []}
    current_section = "header"

    for raw_line in text.splitlines():

        line = raw_line.strip()

        if not line:
            continue

        if is_footer(line):
            continue

        detected_section, inline_content = (
            detect_section_heading(line)
        )

        if detected_section is not None:

            current_section = detected_section

            sections.setdefault(
                current_section,
                []
            )

            if inline_content:
                sections[current_section].append(
                    inline_content
                )

        else:
            sections.setdefault(
                current_section,
                []
            ).append(line)

    return {
        key: "\n".join(lines)
        for key, lines in sections.items()
    }


def extract_name(sections):
    header = sections.get("header", "")

    rejected = re.compile(
        r"\b(?:resume|curriculum|vitae|"
        r"student|developer|engineer|"
        r"manager|analyst|designer|"
        r"consultant|specialist|"
        r"university|college|"
        r"information technology|"
        r"computer science|"
        r"email|phone|mobile|contact|"
        r"portfolio|linkedin|github)\b",
        re.IGNORECASE
    )

    lines = [
        clean_text(line)
        for line in header.splitlines()
        if line.strip()
    ]

    for index, candidate in enumerate(lines):

        candidate = re.sub(
            r"^(?:full\s+name|name)\s*:\s*",
            "",
            candidate,
            flags=re.IGNORECASE
        )

        if not candidate or len(candidate) > 70:
            continue

        if rejected.search(candidate):
            continue

        if not re.fullmatch(
            r"[^\W\d_]+(?:[-'\u2019][^\W\d_]+)*"
            r"(?:\s+[^\W\d_]+"
            r"(?:[-'\u2019][^\W\d_]+)*){0,4}",
            candidate,
            re.UNICODE
        ):
            continue

        words = candidate.split()

        if len(words) == 1:
            # A single-word name requires supporting
            # evidence from the resume header.
            emails = re.findall(
                r"([A-Za-z0-9._%+-]+)@"
                r"[A-Za-z0-9.-]+\.[A-Za-z]{2,}",
                header
            )

            supported = any(
                local.casefold() == candidate.casefold()
                for local in emails
            )

            if not supported:
                continue

        if candidate.isupper() or candidate.islower():
            return candidate.title()

        return candidate

    return ""


def find_skills(text):
    found = []

    for skill in KNOWN_SKILLS:
        pattern = (
            r"(?<![A-Za-z0-9+#.])"
            + re.escape(skill)
            + r"(?![A-Za-z0-9+#.])"
        )

        if re.search(pattern, text, re.IGNORECASE):
            found.append(skill)

    return found


def extract_skills(sections):
    return extract_candidate_skills(sections)



def parse_date_token(token, is_end=False):
    token = token.strip().replace(".", "")

    if re.fullmatch(r"\d{4}", token):
        year = int(token)
        month = 12 if is_end else 1

    elif re.fullmatch(r"\d{1,2}/\d{4}", token):
        month_text, year_text = token.split("/")
        month = int(month_text)
        year = int(year_text)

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

    if not 1 <= month <= 12:
        return None

    if not 1900 <= year <= 2100:
        return None

    day = (
        calendar.monthrange(year, month)[1]
        if is_end else 1
    )

    return date(year, month, day)


def calculate_employment_experience(experience_text):
    today = date.today()
    intervals = []

    for match in DATE_RANGE_PATTERN.finditer(
        experience_text
    ):
        start_token = match.group(1)
        end_token = match.group(2)

        start_date = parse_date_token(
            start_token,
            is_end=False
        )

        if end_token.lower() in {
            "present", "current", "now"
        }:
            end_date = today
        else:
            end_date = parse_date_token(
                end_token,
                is_end=True
            )

        if start_date is None or end_date is None:
            continue

        if start_date > today:
            continue

        end_date = min(end_date, today)

        if end_date < start_date:
            continue

        intervals.append((
            start_date.toordinal(),
            end_date.toordinal() + 1
        ))

    if not intervals:
        return None

    intervals.sort()
    merged = []

    for start, end in intervals:
        if not merged or start > merged[-1][1]:
            merged.append([start, end])
        else:
            merged[-1][1] = max(
                merged[-1][1],
                end
            )

    total_days = sum(
        end - start
        for start, end in merged
    )

    return round(total_days / 365.25, 2)


def extract_claimed_experience(text):
    patterns = [
        r"\b(\d+(?:\.\d+)?)\+?\s*years?"
        r"\s+of\s+(?:professional\s+)?experience\b",

        r"\b(?:experience|experienced)\s*:"
        r"\s*(\d+(?:\.\d+)?)\+?\s*years?\b"
    ]

    for pattern in patterns:
        match = re.search(
            pattern,
            text,
            re.IGNORECASE
        )

        if match:
            return float(match.group(1))

    return None


def extract_experience(sections):
    return extract_candidate_experience(sections)


def extract_education(sections):
    result = extract_candidate_education(sections)
    return result["education"]


def extract_list_items(section_text):
    items = []
    seen = set()

    for line in section_text.splitlines():
        line = line.strip().lstrip("-•* ").strip()

        if not line or is_footer(line):
            continue

        if ":" in line:
            item = line.split(":", 1)[0].strip()
        else:
            item = line

        normalized = item.casefold()

        if item and normalized not in seen:
            items.append(item)
            seen.add(normalized)

    return items


def extract_projects(sections):
    project_text = sections.get("projects", "")

    projects = []
    seen = set()

    description_pattern = re.compile(
        r"^(?:built|building|created|creating|"
        r"developed|developing|implemented|"
        r"implementing|designed|designing|"
        r"integrated|integrating|optimized|"
        r"maintained|deployed|tested|improved|"
        r"used|using|worked|managed|added|"
        r"wrote|automated|configured|"
        r"collaborated|led|performed|"
        r"features|includes|provides|"
        r"responsible for)\b",
        re.IGNORECASE
    )

    for raw_line in project_text.splitlines():

        line = raw_line.strip().lstrip(
            "-\u2022*\x7f "
        ).strip()

        if not line or is_footer(line):
            continue

        if description_pattern.match(line):
            continue

        # Separate explicit project titles from descriptions
        # before applying sentence and length filters.
        title = line.split(":", 1)[0].strip()

        if not title:
            continue

        if description_pattern.match(title):
            continue

        # Reject sentence-like titles and wrapped prose.
        if title.endswith((".", "!", "?", ",")):
            continue

        if len(title.split()) > 15:
            continue

        normalized = title.casefold()

        if title and normalized not in seen:
            projects.append(title)
            seen.add(normalized)

    return projects


def extract_certifications(sections):
    items = extract_list_items(
        sections.get("certifications", "")
    )

    cleaned = []

    negative = re.compile(
        r"^(?:none\b|n/?a\b|"
        r"not applicable\b|"
        r"no\b|"
        r"without\b|"
        r"not yet\b)",
        re.IGNORECASE
    )

    for item in items:

        if negative.match(item.strip()):
            continue

        title = re.split(
            r"\s+[-\u2013\u2014]\s+",
            item,
            maxsplit=1
        )[0].strip()

        if title:
            cleaned.append(title)

    return cleaned


def extract_additional_qualifications(sections):
    items = extract_list_items(
        sections.get("additional", "")
    )

    result = []
    seen = set()

    for item in items:

        for part in re.split(r"[,;]", item):

            qualification = clean_text(part)
            qualification = qualification.strip(" .")

            if not qualification:
                continue

            if is_footer(qualification):
                continue

            normalized = qualification.casefold()

            if normalized not in seen:
                result.append(qualification)
                seen.add(normalized)

    return result


def parse_resume(text):
    if not isinstance(text, str) or not text.strip():
        raise ValueError(
            "Resume text cannot be empty."
        )

    sections = extract_sections(text)
    experience_result = extract_experience(sections)

    warnings = list(
        experience_result["warnings"]
    )

    name = extract_name(sections)
    skills = extract_skills(sections)
    education_result = extract_candidate_education(sections)
    education = education_result["education"]

    warnings.extend(
        education_result["warnings"]
    )

    if not name:
        warnings.append(
            "Candidate name could not be identified."
        )

    if not skills:
        warnings.append(
            "No recognized technical skills found."
        )



    candidate = {
        **extract_contact_information(text),
        "name": name,
        "skills": skills,
        "experience": experience_result["years"],
        "education": education,
        "projects": extract_projects(sections),
        "certifications": extract_certifications(sections),
        "additionalQualifications":
            extract_additional_qualifications(sections)
    }

    return {
        **candidate,
        "educationDetails": extract_candidate_education(sections),
        "experienceDetails": {
            "source": experience_result["source"],
            "claimedYears":
                experience_result["claimedYears"],
            "calculatedYears":
                experience_result["calculatedYears"]
        },
        "warnings": warnings
    }
