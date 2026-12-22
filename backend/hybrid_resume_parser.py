import logging
import re
import unicodedata

from backend.resume_parser import (
    parse_resume,
    extract_sections
)

from backend.ai_resume_parser import (
    extract_resume_with_ai
)

from backend.ai_service import AIServiceError


logger = logging.getLogger(__name__)


# ---------------------------------------
# RECOGNIZED SKILL CATEGORY PREFIXES
# ---------------------------------------

SKILL_CATEGORY_PREFIXES = {

    "skills",
    "technical skills",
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
    "web technologies",
    "web development",

    "databases",
    "database technologies",
    "database management",

    "tools",
    "development tools",
    "software tools",
    "developer tools",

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
    "other skills"
}


# ---------------------------------------
# TEXT NORMALIZATION
# ---------------------------------------

def normalize_text(value: str):

    value = unicodedata.normalize(
        "NFKC",
        value
    )

    value = re.sub(
        r"\s+",
        " ",
        value
    )

    return value.strip().casefold()


# ---------------------------------------
# EXTRACT EXPLICIT SKILL ENTRIES
# ---------------------------------------

def extract_skill_entries(
    skills_text: str
):

    entries = []

    for line in skills_text.splitlines():

        line = line.strip().lstrip(
            "-*•\x7f "
        ).strip()

        if not line:
            continue

        # Only remove explicitly recognized
        # skill category prefixes.

        if ":" in line:

            prefix, content = line.split(
                ":",
                1
            )

            normalized_prefix = normalize_text(
                prefix
            )

            if (
                normalized_prefix
                in SKILL_CATEGORY_PREFIXES
            ):

                line = content.strip()

            else:

                # Unknown category prefixes
                # are not accepted as evidence.

                continue

        # Conservatively exclude lines that
        # indicate missing or learning-only skills.

        if re.search(
            r"\b(?:"
            r"no experience|"
            r"not experienced|"
            r"not familiar|"
            r"unfamiliar|"
            r"never used|"
            r"do not know|"
            r"currently learning|"
            r"still learning|"
            r"planning to learn|"
            r"interested in learning|"
            r"learning|"
            r"beginner in"
            r")\b",
            line,
            flags=re.IGNORECASE
        ):

            # Machine Learning and Deep Learning
            # are legitimate technical skill names.

            cleaned_line = re.sub(
                r"\b(?:machine|deep|reinforcement|"
                r"supervised|unsupervised|transfer)"
                r"\s+learning\b",
                "",
                line,
                flags=re.IGNORECASE
            )

            if re.search(
                r"\b(?:"
                r"no experience|"
                r"not experienced|"
                r"not familiar|"
                r"unfamiliar|"
                r"never used|"
                r"do not know|"
                r"currently learning|"
                r"still learning|"
                r"planning to learn|"
                r"interested in learning|"
                r"learning|"
                r"beginner in"
                r")\b",
                cleaned_line,
                flags=re.IGNORECASE
            ):

                continue

        # Split explicitly listed skills.

        parts = re.split(
            r"[,;|•\x7f]+",
            line
        )

        for entry in parts:

            entry = entry.strip().lstrip(
                "-*• "
            ).strip()

            entry = entry.rstrip(".").strip()

            if not entry:
                continue

            if len(entry) > 100:
                continue

            entries.append(entry)

    return entries


# ---------------------------------------
# SOURCE EVIDENCE VALIDATION
# ---------------------------------------

def skill_has_source_evidence(
    skill: str,
    skills_text: str
):

    normalized_skill = normalize_text(
        skill
    )

    if not normalized_skill:
        return False

    if len(normalized_skill) > 100:
        return False

    skill_entries = extract_skill_entries(
        skills_text
    )

    for entry in skill_entries:

        normalized_entry = normalize_text(
            entry
        )

        if normalized_entry == normalized_skill:

            return True

    return False


# ---------------------------------------
# MERGE RULE-BASED AND AI SKILLS
# ---------------------------------------

def merge_skills(
    original_skills: list[str],
    ai_skills: list[str],
    skills_text: str
):

    merged_skills = list(
        original_skills
    )

    seen = {
        normalize_text(skill)
        for skill in original_skills
    }

    added_skills = []

    rejected_skills = []

    # Extract evidence once rather than
    # repeatedly processing the same text.

    source_entries = {
        normalize_text(entry)
        for entry in extract_skill_entries(
            skills_text
        )
    }

    for skill in ai_skills:

        skill = skill.strip()

        normalized = normalize_text(
            skill
        )

        if not normalized:
            continue

        if normalized in seen:
            continue

        if (
            len(normalized) <= 100
            and normalized in source_entries
        ):

            merged_skills.append(
                skill
            )

            added_skills.append(
                skill
            )

            seen.add(
                normalized
            )

        else:

            rejected_skills.append(
                skill
            )

    return (
        merged_skills,
        added_skills,
        rejected_skills
    )


# ---------------------------------------
# HYBRID RESUME PARSER
# ---------------------------------------

def parse_resume_hybrid(
    resume_text: str,
    use_ai: bool = True
):

    # Step 1: Run deterministic parser

    original_candidate = parse_resume(
        resume_text
    )

    from backend.donor_skill_adapter import supplement_skills

    original_candidate["skills"] = supplement_skills(
        resume_text, original_candidate["skills"]
    )

    candidate = dict(
        original_candidate
    )

    candidate["warnings"] = list(
        original_candidate["warnings"]
    )

    # Step 2: Initialize processing metadata

    metadata = {

        "extractionMethod": "rule_based",

        "aiRequested": use_ai,

        "aiUsed": False,

        "aiFallback": False,

        "model": None,

        "durationSeconds": 0,

        "schemaValidated": False,

        "sourceValidated": False,

        "skillEvidenceChecked": False,

        "originalSkillCount": len(
            original_candidate["skills"]
        ),

        "finalSkillCount": len(
            original_candidate["skills"]
        ),

        "addedSkills": [],

        "rejectedSkills": [],

        "experiencePreserved": True,

        "educationPreserved": True,

        "error": None
    }

    # Step 3: Return deterministic result
    # when AI is disabled

    if not use_ai:

        return {
            **candidate,
            "aiMetadata": metadata
        }

    # Step 4: Request AI extraction

    try:

        ai_result = extract_resume_with_ai(
            resume_text
        )

    except AIServiceError as error:

        logger.warning(
            "AI extraction unavailable. "
            "Using rule-based parser."
        )

        metadata["aiFallback"] = True

        metadata["error"] = str(error)

        return {
            **candidate,
            "aiMetadata": metadata
        }

    ai_candidate = ai_result[
        "candidate"
    ]

    ai_metadata = ai_result[
        "aiMetadata"
    ]

    # Step 5: Extract source sections

    sections = extract_sections(
        resume_text
    )

    skills_text = sections.get(
        "skills",
        ""
    )

    # Step 6: Validate and merge AI skills

    (
        merged_skills,
        added_skills,
        rejected_skills
    ) = merge_skills(

        original_candidate["skills"],

        ai_candidate["skills"],

        skills_text
    )

    candidate["skills"] = merged_skills

    # Step 7: Preserve deterministic fields

    candidate["experience"] = (
        original_candidate["experience"]
    )

    candidate["experienceDetails"] = (
        original_candidate["experienceDetails"]
    )

    candidate["education"] = (
        original_candidate["education"]
    )

    # Step 8: Remove outdated skill warning

    if merged_skills:

        candidate["warnings"] = [

            warning

            for warning
            in candidate["warnings"]

            if warning !=
            "No recognized technical skills found."
        ]

    # Step 9: Record rejected AI suggestions

    if rejected_skills:

        candidate["warnings"].append(

            "Some AI-suggested skills were excluded "
            "because explicit skill-list evidence "
            "could not be established."
        )

    # Step 10: Update AI metadata

    metadata.update({

        "extractionMethod": "hybrid",

        "aiUsed": True,

        "model": ai_metadata["model"],

        "durationSeconds":
            ai_metadata["durationSeconds"],

        "schemaValidated": True,

        "skillEvidenceChecked": True,

        "finalSkillCount": len(
            merged_skills
        ),

        "addedSkills": added_skills,

        "rejectedSkills": rejected_skills
    })

    # Step 11: Return compatible candidate data

    return {

        **candidate,

        "aiMetadata": metadata
    }