
import re

from backend.skill_extractor import (
    find_known_skills,
    extract_explicit_skills,
    is_valid_skill_entry,
    contains_negative_statement
)

from backend.skill_normalizer import (
    normalize_skills,
    normalize_key
)


# ==========================================
# JOB DESCRIPTION SECTION HEADINGS
# ==========================================

SECTION_HEADINGS = {
    "required": {
        "requirements",
        "required qualifications",
        "minimum qualifications",
        "essential qualifications",
        "mandatory requirements",
        "job requirements",
        "candidate requirements",
        "essential requirements",
        "minimum requirements",
        "what you bring",
        "what we are looking for"
    },

    "skills": {
        "required skills",
        "technical skills",
        "mandatory skills",
        "essential skills",
        "required technical skills",
        "key skills",
        "skills required"
    },

    "experience": {
        "experience",
        "required experience",
        "minimum experience",
        "work experience",
        "experience requirements"
    },

    "education": {
        "education",
        "required education",
        "educational requirements",
        "academic qualifications",
        "minimum education"
    },

    "preferred": {
        "preferred qualifications",
        "preferred skills",
        "desirable qualifications",
        "desired skills",
        "nice to have",
        "bonus skills",
        "optional requirements",
        "preferred requirements"
    },

    "projects": {
        "preferred projects",
        "desired projects",
        "project experience"
    },

    "certifications": {
        "preferred certifications",
        "desired certifications"
    },

    "additional": {
        "additional requirements",
        "additional qualifications",
        "soft skills",
        "interpersonal skills"
    },

    "ignored": {
        "about us",
        "about the company",
        "company overview",
        "company description",
        "responsibilities",
        "job responsibilities",
        "key responsibilities",
        "duties",
        "job duties",
        "benefits",
        "salary",
        "compensation",
        "what we offer",
        "how to apply",
        "equal opportunity statement",
        "location",
        "employment type"
    }
}


HEADING_LOOKUP = {
    heading: section
    for section, headings in SECTION_HEADINGS.items()
    for heading in headings
}


# ==========================================
# EXTRACTION PATTERNS
# ==========================================

OPTIONAL_PATTERN = re.compile(
    r"\b(?:preferred|optional|desirable|"
    r"nice to have|nice-to-have|"
    r"a plus|an advantage|bonus|"
    r"not required|not mandatory)\b",
    re.IGNORECASE
)


MANDATORY_PATTERN = re.compile(
    r"\b(?:required|mandatory|essential|"
    r"must have|must possess|"
    r"minimum|at least)\b",
    re.IGNORECASE
)


ALTERNATIVE_PATTERN = re.compile(
    r"\b(?:or|either|equivalent)\b",
    re.IGNORECASE
)


SENSITIVE_PATTERN = re.compile(
    r"\b(?:age|gender|male|female|"
    r"religion|religious|ethnicity|"
    r"race|marital status|nationality|"
    r"pregnancy|disability)\b",
    re.IGNORECASE
)


EXPERIENCE_PATTERN = re.compile(
    r"(?P<minimum>\d+(?:\.\d+)?)"
    r"\s*\+?\s*"
    r"(?:(?:-|–|—|to)\s*"
    r"\d+(?:\.\d+)?\s*)?"
    r"(?P<unit>years?|yrs?|months?|mos?)"
    r"\b",
    re.IGNORECASE
)


ZERO_EXPERIENCE_PATTERN = re.compile(
    r"\b(?:no\s+(?:prior\s+)?"
    r"(?:work\s+|professional\s+)?"
    r"experience\s+(?:is\s+)?required"
    r"|experience\s*:\s*none"
    r"|zero\s+years?\s+of\s+experience)\b",
    re.IGNORECASE
)


DEGREE_PATTERNS = [
    (
        "Diploma",
        1,
        re.compile(
            r"\b(?:diploma|associate degree|"
            r"HND|DAE)\b",
            re.IGNORECASE
        )
    ),

    (
        "Bachelor",
        2,
        re.compile(
            r"\b(?:bachelor(?:'s|s)?|"
            r"BSc|BS|BA|BBA|BCom|BTech|"
            r"BSIT|BSCS|BSSE)\b",
            re.IGNORECASE
        )
    ),

    (
        "Master",
        3,
        re.compile(
            r"\b(?:master(?:'s|s)?|"
            r"MSc|MS|MA|MBA|MCom|"
            r"MTech|MPhil)\b",
            re.IGNORECASE
        )
    ),

    (
        "PhD",
        4,
        re.compile(
            r"\b(?:Ph\.?D\.?|doctorate|"
            r"doctoral degree)\b",
            re.IGNORECASE
        )
    )
]


# ==========================================
# TEXT CLEANING
# ==========================================

NEGATED_REQUIREMENT_PATTERN = re.compile(
    r"\b(?:not\s+(?:required|necessary|mandatory)"
    r"|no\s+(?:need|requirement)\s+for"
    r"|no\s+experience\s+(?:with|in|using)"
    r"|without\s+requiring)\b",
    re.IGNORECASE
)

NEGATED_EDUCATION_PATTERN = re.compile(
    r"\bno\s+(?:formal\s+)?"
    r"(?:bachelor|master|degree|diploma|"
    r"phd|doctorate|educational qualification)",
    re.IGNORECASE
)

SEMANTIC_REQUIREMENTS = {
    "Teamwork": re.compile(
        r"\b(?:work(?:ing)?\s+(?:well\s+)?"
        r"(?:in|within|as part of)\s+a\s+team"
        r"|team player|team collaboration"
        r"|collaborative team)\b",
        re.IGNORECASE
    ),

    "Communication": re.compile(
        r"\b(?:communicate effectively"
        r"|verbal and written communication"
        r"|communication skills)\b",
        re.IGNORECASE
    ),

    "Time Management": re.compile(
        r"\b(?:manage time effectively"
        r"|meet deadlines"
        r"|time management)\b",
        re.IGNORECASE
    ),

    "Leadership": re.compile(
        r"\b(?:lead a team"
        r"|leadership skills)\b",
        re.IGNORECASE
    )
}

# ==========================================

def clean_line(line):

    line = line.strip()

    line = re.sub(
        r"^[\s•▪◦●*✓✔\-]+",
        "",
        line
    )

    line = re.sub(
        r"^\d+[.)]\s+",
        "",
        line
    )

    return line.strip()


def unique_items(items):

    result = []
    seen = set()

    for item in items:

        item = item.strip()

        if not item:
            continue

        key = normalize_key(item)

        if key not in seen:

            seen.add(key)
            result.append(item)

    return result


# ==========================================
# SECTION DETECTION
# ==========================================

def detect_heading(line):

    cleaned = clean_line(line)

    normalized = cleaned.rstrip(":").casefold()

    if normalized in HEADING_LOOKUP:

        return HEADING_LOOKUP[normalized], ""

    if ":" in cleaned:

        prefix, content = cleaned.split(":", 1)

        prefix = prefix.strip().casefold()

        if prefix in HEADING_LOOKUP:

            return (
                HEADING_LOOKUP[prefix],
                content.strip()
            )

    return None, cleaned


def split_requirement_clauses(line):

    # Split only when both sides contain explicit
    # priority markers. Preserve ordinary skill lists.

    parts = re.split(
        r"[,;]\s*|\s+(?:but|while|whereas)\s+",
        line,
        flags=re.IGNORECASE
    )

    parts = [
        part.strip()
        for part in parts
        if part.strip()
    ]

    if len(parts) < 2:
        return [line]

    classified = all(
        MANDATORY_PATTERN.search(part)
        or OPTIONAL_PATTERN.search(part)
        or NEGATED_REQUIREMENT_PATTERN.search(part)
        for part in parts
    )

    if classified:
        return parts

    return [line]


def extract_job_sections(text):

    sections = {
        "header": []
    }

    for section in SECTION_HEADINGS:

        sections[section] = []

    current_section = "header"

    for raw_line in text.splitlines():

        line = clean_line(raw_line)

        if not line:
            continue

        heading, content = detect_heading(line)

        if heading:

            current_section = heading

            if content:

                sections[current_section].append(
                    content
                )

        else:

            if current_section == "header":

                # Handle explicitly stated requirements
                # in descriptions without section headings.

                if OPTIONAL_PATTERN.search(line):

                    sections["preferred"].append(line)

                elif (
                    MANDATORY_PATTERN.search(line)
                    or ZERO_EXPERIENCE_PATTERN.search(line)
                ):

                    sections["required"].extend(
                        split_requirement_clauses(line)
                    )

                else:

                    sections["header"].append(line)

            elif current_section in {
                "required",
                "skills",
                "additional"
            }:

                sections[current_section].extend(
                    split_requirement_clauses(line)
                )

            else:

                sections[current_section].append(line)

    return sections


# ==========================================
# JOB TITLE EXTRACTION
# ==========================================

def extract_job_title(sections):

    header = sections.get("header", [])

    for line in header:

        match = re.match(
            r"^(?:job title|position|job role|role)"
            r"\s*:\s*(.+)$",
            line,
            re.IGNORECASE
        )

        if match:

            return match.group(1).strip()[:200]

    for line in header:

        if line.casefold() in {
            "job description",
            "job vacancy",
            "career opportunity",
            "we are hiring"
        }:

            continue

        if ":" in line:
            continue

        if len(line) > 100:
            continue

        if len(line.split()) > 10:
            continue

        if MANDATORY_PATTERN.search(line):
            continue

        if OPTIONAL_PATTERN.search(line):
            continue

        return line[:200]

    return ""


# ==========================================
# EXPERIENCE EXTRACTION
# ==========================================

def extract_required_experience(lines, warnings):

    values = []

    for line in lines:

        if SENSITIVE_PATTERN.search(line):
            continue

        if ZERO_EXPERIENCE_PATTERN.search(line):

            values.append(0.0)
            continue

        if (
            OPTIONAL_PATTERN.search(line)
            or NEGATED_REQUIREMENT_PATTERN.search(line)
        ):
            continue

        if re.search(
            r"\b(?:internship duration|contract duration|"
            r"notice period|probation period|"
            r"available for)\b",
            line,
            re.IGNORECASE
        ):
            continue

        if re.search(
            r"\bexperience\s+(?:with|in|using)\b",
            line,
            re.IGNORECASE
        ):

            warnings.append(
                "Skill-specific experience requires "
                "manual review: " + line
            )

            continue

        if ZERO_EXPERIENCE_PATTERN.search(line):

            values.append(0.0)
            continue

        for match in EXPERIENCE_PATTERN.finditer(line):

            value = float(match.group("minimum"))

            unit = match.group("unit").lower()

            if unit.startswith(("month", "mo")):

                value /= 12

            if 0 <= value <= 80:

                values.append(round(value, 2))

    values = sorted(set(values))

    if not values:

        warnings.append(
            "Minimum experience could not be "
            "determined. Recruiter confirmation "
            "is recommended."
        )

        return None

    if len(values) > 1:

        warnings.append(
            "Multiple experience requirements were "
            "found. The highest extracted minimum "
            "is suggested for recruiter review."
        )

    return max(values)


# ==========================================
# EDUCATION EXTRACTION
# ==========================================

def extract_required_education(lines, warnings):

    levels = []

    for line in lines:

        if (
            OPTIONAL_PATTERN.search(line)
            or NEGATED_REQUIREMENT_PATTERN.search(line)
            or NEGATED_EDUCATION_PATTERN.search(line)
            or SENSITIVE_PATTERN.search(line)
        ):
            continue

        matches = []

        for degree, level, pattern in DEGREE_PATTERNS:

            if pattern.search(line):

                matches.append((level, degree))

        if not matches:
            continue

        if ALTERNATIVE_PATTERN.search(line):

            warnings.append(
                "Alternative or equivalent educational "
                "qualifications require recruiter review: "
                + line
            )

        if len(matches) > 1:

            if ALTERNATIVE_PATTERN.search(line):

                levels.append(min(matches))

            else:

                levels.append(max(matches))

        else:

            levels.append(matches[0])

        if re.search(
            r"\b(?:degree|bachelor|master)\b"
            r".*\bin\b",
            line,
            re.IGNORECASE
        ):

            warnings.append(
                "Degree specialization requires "
                "manual review: " + line
            )

    if not levels:
        return ""

    if len(set(levels)) > 1:

        warnings.append(
            "Multiple education requirements were "
            "found. Confirm the intended minimum."
        )

    return max(levels)[1]


# ==========================================
# REQUIRED SKILL EXTRACTION
# ==========================================

def extract_required_skills(
    sections,
    warnings,
    preferred_skills
):

    skills = []

    for section in ["skills", "required"]:

        for line in sections.get(section, []):

            if SENSITIVE_PATTERN.search(line):

                warnings.append(
                    "A potentially sensitive requirement "
                    "was excluded from automated scoring."
                )

                continue

            if NEGATED_REQUIREMENT_PATTERN.search(line):
                continue

            if OPTIONAL_PATTERN.search(line):

                preferred_skills.extend(
                    find_known_skills(line)
                )

                warnings.append(
                    "Optional or mixed-priority requirement "
                    "requires review: " + line
                )

                continue

            if ALTERNATIVE_PATTERN.search(line):

                if find_known_skills(line):

                    warnings.append(
                        "Alternative skill requirement "
                        "requires manual review: " + line
                    )

                continue

            if re.search(
                r"\b(?:not required|not necessary|"
                r"no need for|no requirement for)\b",
                line,
                re.IGNORECASE
            ):

                continue

            if re.search(
                r"\b(?:degree|bachelor|master|"
                r"diploma|certification|certificate)\b",
                line,
                re.IGNORECASE
            ):

                continue

            known = find_known_skills(line)

            if section == "skills":

                # Allow unknown skill names only
                # in explicitly listed skill sections.

                if not re.search(
                    r"\b(?:experience|knowledge|"
                    r"proficiency|familiarity|"
                    r"ability|must|required)\b",
                    line,
                    re.IGNORECASE
                ):

                    if not re.search(
                        r"\band\b",
                        line,
                        re.IGNORECASE
                    ):

                        skills.extend(
                            extract_explicit_skills(line)
                        )

            skills.extend(known)

    return normalize_skills(skills)


# ==========================================
# PREFERRED QUALIFICATIONS
# ==========================================


def extract_preferred_skill_names(line):

    line = clean_line(line).rstrip(".").strip()

    if not line:
        return []

    if SENSITIVE_PATTERN.search(line):
        return []

    if NEGATED_REQUIREMENT_PATTERN.search(line):
        return []

    if contains_negative_statement(line):
        return []

    # Do not interpret educational qualifications,
    # experience durations or credentials as skills.

    if any(
        pattern.search(line)
        for degree, level, pattern in DEGREE_PATTERNS
    ):
        return []

    if EXPERIENCE_PATTERN.search(line):
        return []

    if re.search(
        r"\b(?:degree|diploma|certifications?|"
        r"certificates?|certified|projects?|"
        r"salary|benefits|notice period|"
        r"working hours|relocation|"
        r"work authorization|availability)\b",
        line,
        re.IGNORECASE
    ):
        return []

    # Remove common qualification wording.

    cleaned = re.sub(
        r"^(?:basic\s+|strong\s+|advanced\s+)?"
        r"(?:knowledge of|experience with|"
        r"experience in|familiarity with|"
        r"proficiency in|understanding of|"
        r"skills in)\s+",
        "",
        line,
        flags=re.IGNORECASE
    )

    cleaned = re.sub(
        r"\s+(?:is\s+|are\s+)?"
        r"(?:preferred|desirable|optional|"
        r"a plus|an advantage|nice to have|"
        r"nice-to-have|bonus)\s*$",
        "",
        cleaned,
        flags=re.IGNORECASE
    )

    cleaned = re.sub(
        r"\s+(?:knowledge|experience|"
        r"proficiency|familiarity)\s*$",
        "",
        cleaned,
        flags=re.IGNORECASE
    )

    # Avoid interpreting mixed-priority clauses
    # as simple preferred skill lists.

    if MANDATORY_PATTERN.search(cleaned):
        return []

    if ALTERNATIVE_PATTERN.search(cleaned):
        return []

    # Split explicit lists into individual entries.

    entries = re.split(
        r"[,;|]+|\s+and\s+|\s+&\s+",
        cleaned,
        flags=re.IGNORECASE
    )

    skills = []

    for entry in entries:

        entry = entry.strip().rstrip(".").strip()

        if not entry:
            continue

        if re.search(
            r"\b(?:ability|must|required|"
            r"should|candidate|applicant|"
            r"willing|available|"
            r"responsible|demonstrated|"
            r"experience|knowledge|"
            r"preferred|optional|"
            r"working|work with|"
            r"able to|looking for|"
            r"will be|would be)\b",
            entry,
            re.IGNORECASE
        ):

            continue

        # Accept short, explicitly listed skill names.
        # Reject long or sentence-like descriptions.

        if len(entry.split()) > 4:
            continue

        if not re.fullmatch(
            r"[A-Za-z0-9][A-Za-z0-9 .+#/&_-]*",
            entry
        ):

            continue

        if not is_valid_skill_entry(entry):
            continue

        skills.extend(
            extract_explicit_skills(entry)
        )

    return normalize_skills(skills)


def extract_preferred_qualifications(
    sections,
    preferred_skills,
    warnings
):

    projects = []
    certifications = []

    for line in sections.get("projects", []):

        if not SENSITIVE_PATTERN.search(line):

            projects.append(line.rstrip("."))

    for line in sections.get("certifications", []):

        if not SENSITIVE_PATTERN.search(line):

            certifications.append(line.rstrip("."))

    for line in sections.get("preferred", []):

        if SENSITIVE_PATTERN.search(line):
            continue

        if re.search(
            r"\b(?:certification|certifications|"
            r"certificate|certified)\b",
            line,
            re.IGNORECASE
        ):

            certifications.append(line.rstrip("."))

        elif re.search(
            r"\bprojects?\b",
            line,
            re.IGNORECASE
        ):

            projects.append(line.rstrip("."))

        else:

            extracted = extract_preferred_skill_names(
                line
            )

            preferred_skills.extend(extracted)

            if not extracted:

                warnings.append(
                    "Unmapped preferred qualification "
                    "requires review: " + line
                )

    return (
        unique_items(projects),
        unique_items(certifications)
    )


# ==========================================
# ADDITIONAL REQUIREMENTS
# ==========================================

def extract_additional_requirements(
    sections,
    warnings
):

    requirements = []

    for line in sections.get("additional", []):

        if SENSITIVE_PATTERN.search(line):

            warnings.append(
                "A potentially sensitive additional "
                "requirement was excluded."
            )

            continue

        if OPTIONAL_PATTERN.search(line):
            continue

        if ALTERNATIVE_PATTERN.search(line):

            warnings.append(
                "Alternative additional requirement "
                "requires manual review: " + line
            )

            continue

        if NEGATED_REQUIREMENT_PATTERN.search(line):
            continue

        known = find_known_skills(line)

        for canonical, pattern in SEMANTIC_REQUIREMENTS.items():

            if pattern.search(line):

                known.append(canonical)

        known = normalize_skills(known)

        if known:

            requirements.extend(known)

        else:

            warnings.append(
                "Unmapped additional requirement "
                "requires review: " + line
            )

    return unique_items(requirements)


# ==========================================
# MAIN JOB DESCRIPTION PARSER
# ==========================================

def parse_job_description(text):

    if not isinstance(text, str) or not text.strip():

        raise ValueError(
            "Job description text cannot be empty."
        )

    sections = extract_job_sections(text)

    warnings = []
    preferred_skills = []

    title = extract_job_title(sections)

    if not title:

        warnings.append(
            "Job title could not be identified."
        )

    experience_lines = (
        sections.get("experience", [])
        + [
            line
            for line in sections.get("required", [])
            if re.search(
                r"\bexperience\b",
                line,
                re.IGNORECASE
            )
        ]
    )

    education_lines = (
        sections.get("education", [])
        + sections.get("required", [])
    )

    required_experience = (
        extract_required_experience(
            experience_lines,
            warnings
        )
    )

    required_education = (
        extract_required_education(
            education_lines,
            warnings
        )
    )

    required_skills = extract_required_skills(
        sections,
        warnings,
        preferred_skills
    )

    projects, certifications = (
        extract_preferred_qualifications(
            sections,
            preferred_skills,
            warnings
        )
    )

    additional_requirements = (
        extract_additional_requirements(
            sections,
            warnings
        )
    )

    preferred_skills = normalize_skills(
        preferred_skills
    )

    required_keys = {
        normalize_key(skill)
        for skill in required_skills
    }

    preferred_skills = [
        skill
        for skill in preferred_skills
        if normalize_key(skill) not in required_keys
    ]

    if preferred_skills:

        warnings.append(
            "Preferred skills are provided for review "
            "and have not been added to mandatory skills."
        )

    if not required_skills:

        warnings.append(
            "No mandatory skills were identified."
        )

    job = {
        "title": title,
        "requiredSkills": required_skills,
        "requiredExperience": required_experience,
        "requiredEducation": required_education,
        "preferredProjects": projects,
        "preferredCertifications": certifications,
        "additionalRequirements": (
            additional_requirements
        )
    }

    return {
        "job": job,
        "preferredSkills": preferred_skills,
        "warnings": unique_items(warnings),
        "extractionMethod": "rule_based",
        "requiresReview": True
    }
