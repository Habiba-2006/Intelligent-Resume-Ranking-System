
import re

from backend.skill_normalizer import normalize_skills


# ==========================================
# SKILL DICTIONARY
# ==========================================

KNOWN_SKILLS = [
    # Programming
    "Python", "Java", "JavaScript", "TypeScript",
    "C++", "C#", "C", "PHP", "Ruby", "Go",
    "Rust", "Swift", "Kotlin", "R", "MATLAB",
    "Dart", "SQL",

    # Web development
    "HTML", "CSS", "React", "Angular", "Vue.js",
    "Node.js", "Next.js", "Express.js",
    "FastAPI", "Django", "Flask", "Laravel",
    "Spring Boot", ".NET", "ASP.NET Core",
    "Bootstrap", "Tailwind CSS",

    # Databases
    "PostgreSQL", "MySQL", "MongoDB",
    "SQLite", "Redis", "Oracle",
    "Microsoft SQL Server", "Firebase",

    # Tools and platforms
    "Git", "GitHub", "GitLab", "Docker",
    "Kubernetes", "Postman", "VS Code",
    "Linux", "Jenkins", "Terraform",
    "AWS", "Azure", "Google Cloud Platform",

    # Computer science concepts
    "Data Structures", "Algorithms",
    "Object-Oriented Programming",
    "Database Design", "REST API",
    "API Testing", "System Design",
    "Software Testing", "Networking",
    "Cybersecurity",

    # Artificial intelligence
    "Machine Learning", "Deep Learning",
    "Artificial Intelligence",
    "Natural Language Processing",
    "TensorFlow", "PyTorch", "Pandas",
    "NumPy", "Scikit-learn", "OpenCV",

    # Design
    "Figma", "Adobe Photoshop",
    "Adobe Illustrator", "Canva",
    "UI Design", "UX Design",

    # Business and management
    "Project Management", "Leadership",
    "Communication", "Teamwork",
    "Microsoft Excel", "Microsoft Word",
    "Microsoft PowerPoint", "Power BI",
    "Tableau", "Data Analysis",
    "Digital Marketing", "SEO",
    "Content Writing", "Accounting",
    "Financial Analysis", "Customer Service",
    "Sales", "Recruitment", "Bookkeeping",
    "Market Research", "Time Management"
]


# ==========================================
# ALTERNATIVE SKILL NAMES
# ==========================================

SKILL_ALIASES = [
    "JS", "TS", "CPP", "C Sharp",
    "ReactJS", "React.js",
    "NodeJS", "NextJS",
    "Postgres", "My SQL",
    "Mongo DB", "Fast API",
    "REST APIs", "RESTful API",
    "RESTful APIs", "OOP", "DSA",
    "ML", "NLP", "K8s", "GCP",
    "MSSQL", "SQL Server"
]


# ==========================================
# SKILL CATEGORIES
# ==========================================

SKILL_CATEGORIES = {
    "category",
    "categories",
    "skills",
    "technical skills",
    "professional skills",
    "soft skills",
    "hard skills",
    "programming",
    "programming languages",
    "languages",
    "frameworks",
    "libraries",
    "frameworks and libraries",
    "frameworks & libraries",
    "frontend",
    "frontend technologies",
    "backend",
    "backend technologies",
    "web development",
    "web technologies",
    "databases",
    "database technologies",
    "database management",
    "tools",
    "development tools",
    "developer tools",
    "software tools",
    "concepts",
    "technical concepts",
    "computer science concepts",
    "technologies",
    "technical expertise",
    "tech stack",
    "technology stack",
    "cloud",
    "cloud platforms",
    "cloud technologies",
    "devops",
    "devops tools",
    "operating systems",
    "version control",
    "testing",
    "testing tools",
    "machine learning",
    "artificial intelligence",
    "data science",
    "data analysis",
    "networking",
    "cybersecurity",
    "core competencies",
    "other skills",
    "design",
    "design tools",
    "business skills",
    "management skills",
    "interpersonal skills",
    "marketing skills",
    "accounting skills",
    "office tools",
    "software"
}


# ==========================================
# NEGATION AND UNCERTAINTY FILTERS
# ==========================================

NEGATIVE_PATTERN = re.compile(
    r"\b(?:"
    r"no\s+(?:prior\s+)?(?:experience|knowledge|skills?)"
    r"|no\s+familiarity"
    r"|no\s+proficiency"
    r"|not\s+(?:familiar|experienced|proficient|skilled)"
    r"|never\s+(?:used|worked|learned)"
    r"|lack(?:s|ing)?\s+(?:experience|knowledge)"
    r"|unfamiliar\s+with"
    r"|without\s+(?:experience|knowledge)"
    r"|currently\s+learning"
    r"|still\s+learning"
    r"|planning\s+to\s+learn"
    r"|interested\s+in\s+learning"
    r"|want\s+to\s+learn"
    r"|willing\s+to\s+learn"
    r"|not\s+yet\s+learned"
    r"|learning\b"
    r")\b",
    re.IGNORECASE
)

# Preserve legitimate skill names containing
# the word "learning".

LEARNING_SKILL_PATTERN = re.compile(
    r"\b(?:machine|deep|reinforcement|"
    r"supervised|unsupervised|transfer|"
    r"federated|statistical)\s+learning\b",
    re.IGNORECASE
)


DESCRIPTION_PATTERN = re.compile(
    r"^(?:"
    r"i\b|we\b|my\b|our\b"
    r"|worked\b|developed\b|created\b"
    r"|implemented\b|responsible\b"
    r"|looking\b|seeking\b|managed\b"
    r"|completed\b|participated\b"
    r"|experienced\s+in\b"
    r"|proficient\s+in\b"
    r"|familiar\s+with\b"
    r"|learning\b"
    r"|available\b"
    r"|availability\b"
    r"|ready\s+to\b"
    r"|references\b"
    r"|notice\s+period\b"
    r"|salary\s+expectations?\b"
    r"|willing\s+to\b"
    r"|open\s+to\b"
    r"|can\s+start\b"
    r"|able\s+to\s+start\b"
    r")",
    re.IGNORECASE
)


# ==========================================
# CLEANING UTILITIES
# ==========================================

def clean_skill_text(text):
    text = text.replace("\x7f", " ")
    text = re.sub(r"\s+", " ", text)

    return text.strip()


def clean_skill_line(line):
    return line.strip().lstrip(
        "-•*▪◦●✓✔\x7f "
    ).strip()


def contains_negative_statement(text):
    masked = LEARNING_SKILL_PATTERN.sub(
        lambda match: " " * len(match.group()),
        text
    )

    return bool(
        NEGATIVE_PATTERN.search(masked)
    )


def remove_negative_suffix(text):
    """
    Preserve positive claims before a negative
    or uncertain statement.

    Example:
    Python, SQL, no experience with Docker
    becomes:
    Python, SQL
    """

    masked = LEARNING_SKILL_PATTERN.sub(
        lambda match: " " * len(match.group()),
        text
    )

    match = NEGATIVE_PATTERN.search(masked)

    if not match:
        return text.strip()

    positive_part = text[:match.start()]

    positive_part = re.sub(
        r"\b(?:but|and|however|although)\s*$",
        "",
        positive_part,
        flags=re.IGNORECASE
    )

    return positive_part.rstrip(
        " ,;|:-–—"
    ).strip()


def remove_category_prefix(line):
    """
    Remove recognized category headings without
    removing legitimate standalone skills.
    """

    if ":" not in line:
        return line

    prefix, content = line.split(":", 1)

    category = clean_skill_text(
        prefix
    ).casefold()

    if category in SKILL_CATEGORIES:
        return content.strip()

    return line


def remove_proficiency_label(skill):
    skill = re.sub(
        r"\s*\((?:"
        r"beginner|intermediate|advanced|expert"
        r"|basic|proficient"
        r")\)\s*$",
        "",
        skill,
        flags=re.IGNORECASE
    )

    skill = re.sub(
        r"\s*[-–—]\s*(?:"
        r"beginner|intermediate|advanced|expert"
        r"|basic|proficient"
        r")$",
        "",
        skill,
        flags=re.IGNORECASE
    )

    return skill.strip()


# ==========================================
# DICTIONARY MATCHING
# ==========================================

def build_skill_patterns():
    patterns = []

    for skill in KNOWN_SKILLS + SKILL_ALIASES:

        # Allow sentence-ending punctuation,
        # but prevent partial matches inside
        # technology names such as Node.js.

        pattern = (
            r"(?<![A-Za-z0-9+#.])"
            + re.escape(skill)
            + r"(?![A-Za-z0-9+#]|\.[A-Za-z0-9])"
        )

        flags = (
            0
            if skill in {"C", "R", "Go"}
            else re.IGNORECASE
        )

        patterns.append((
            skill,
            re.compile(pattern, flags)
        ))

    return patterns


SKILL_PATTERNS = build_skill_patterns()


def find_known_skills(text):
    found = []

    statements = re.split(
        r"[\n;]+|(?<=[.!?])\s+",
        text
    )

    for statement in statements:

        statement = clean_skill_line(statement)

        statement = remove_category_prefix(
            statement
        )

        statement = remove_negative_suffix(
            statement
        )

        if not statement:
            continue

        # Avoid matching skill names inside
        # email addresses and web links.

        statement = re.sub(
            r"\S+@\S+|https?://\S+|www\.\S+",
            "",
            statement,
            flags=re.IGNORECASE
        )

        for skill, pattern in SKILL_PATTERNS:

            if pattern.search(statement):
                found.append(skill)

    return normalize_skills(found)


# ==========================================
# DYNAMIC ENTRY VALIDATION
# ==========================================

def is_valid_skill_entry(skill):

    if not skill:
        return False

    if len(skill) > 80:
        return False

    if len(skill.split()) > 7:
        return False

    if not re.search(r"[A-Za-z]", skill):
        return False

    if "@" in skill:
        return False

    if re.search(
        r"https?://|www\.",
        skill,
        re.IGNORECASE
    ):
        return False

    if contains_negative_statement(skill):
        return False

    if DESCRIPTION_PATTERN.search(skill):
        return False

    if skill.casefold() in {
        "none",
        "nil",
        "n/a",
        "not applicable",
        "references",
        "references available upon request",
        "beginner",
        "intermediate",
        "advanced",
        "expert",
        "basic"
    }:
        return False

    if re.search(r"[!?=:]", skill):
        return False

    # Some category names are also valid skills.
    # Preserve them when explicitly listed.

    known_names = {
        item.casefold()
        for item in KNOWN_SKILLS + SKILL_ALIASES
    }

    if (
        skill.casefold() in SKILL_CATEGORIES
        and skill.casefold() not in known_names
    ):
        return False

    return True


# ==========================================
# DYNAMIC SKILL EXTRACTION
# ==========================================

def extract_explicit_skills(skills_text):
    extracted = []

    for raw_line in skills_text.splitlines():

        line = clean_skill_line(raw_line)

        if not line:
            continue

        # Remove category names before matching.

        line = remove_category_prefix(line)

        # Preserve positive claims before
        # negative or uncertain statements.

        line = remove_negative_suffix(line)

        if not line:
            continue

        # Ignore standalone non-skill sentences.

        if DESCRIPTION_PATTERN.search(line):
            extracted.extend(
                find_known_skills(line)
            )
            continue

        # Unknown colon-prefixed content:
        # use conservative dictionary matching.

        if ":" in line:
            extracted.extend(
                find_known_skills(line)
            )
            continue

        entries = re.split(
            r"[,;|•▪◦●\x7f]+",
            line
        )

        for entry in entries:

            entry = clean_skill_text(entry)

            entry = entry.rstrip(".").strip()

            entry = remove_proficiency_label(
                entry
            )

            if is_valid_skill_entry(entry):

                extracted.append(entry)

            elif not contains_negative_statement(entry):

                extracted.extend(
                    find_known_skills(entry)
                )

    return normalize_skills(extracted)


# ==========================================
# MAIN EXTRACTION FUNCTION
# ==========================================

def extract_candidate_skills(sections):

    skills_text = sections.get(
        "skills", ""
    )

    if skills_text.strip():

        explicit_skills = extract_explicit_skills(
            skills_text
        )

        known_skills = find_known_skills(
            skills_text
        )

        return normalize_skills(
            explicit_skills + known_skills
        )

    # Conservative fallback when the resume
    # does not contain an explicit skills section.

    combined_text = "\n".join(
        sections.get(section, "")
        for section in [
            "summary",
            "experience",
            "projects"
        ]
    )

    return find_known_skills(
        combined_text
    )
