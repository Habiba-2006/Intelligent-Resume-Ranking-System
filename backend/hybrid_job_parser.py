
import re

from backend.job_description_parser import (
    parse_job_description,
    extract_job_sections,
    split_requirement_clauses,
    OPTIONAL_PATTERN,
    ALTERNATIVE_PATTERN,
    SENSITIVE_PATTERN,
    NEGATED_REQUIREMENT_PATTERN,
    SEMANTIC_REQUIREMENTS
)

from backend.ai_job_parser import (
    extract_job_with_ai
)

from backend.ai_service import (
    AIServiceError
)

from backend.ai_schemas import (
    AIJobData
)

from backend.skill_extractor import (
    find_known_skills,
    extract_explicit_skills
)

from backend.skill_normalizer import (
    normalize_skill,
    normalize_skills,
    normalize_key
)


# ==========================================
# GENERAL UTILITIES
# ==========================================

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


def contains_exact_phrase(text, phrase):

    text = normalize_key(text)
    phrase = normalize_key(phrase)

    if not phrase:
        return False

    pattern = (
        r"(?<![\w+#.])"
        + re.escape(phrase)
        + r"(?![\w+#]|\.[A-Za-z0-9])"
    )

    return bool(
        re.search(pattern, text)
    )


def is_safe_requirement(value):

    if not isinstance(value, str):
        return False

    if not value.strip():
        return False

    if SENSITIVE_PATTERN.search(value):
        return False

    if NEGATED_REQUIREMENT_PATTERN.search(value):
        return False

    if OPTIONAL_PATTERN.search(value):
        return False

    if ALTERNATIVE_PATTERN.search(value):
        return False

    return True


# ==========================================
# MANDATORY REQUIREMENT EVIDENCE
# ==========================================

def collect_mandatory_evidence(sections):

    evidence = []

    for section in ["required", "skills"]:

        for line in sections.get(section, []):

            for clause in split_requirement_clauses(line):

                if not is_safe_requirement(clause):
                    continue

                # Education and certification statements
                # cannot establish mandatory skill evidence.

                if re.search(
                    r"\b(?:degree|bachelor|master|"
                    r"diploma|certification|certificate)\b",
                    clause,
                    re.IGNORECASE
                ):
                    continue

                evidence.append({
                    "section": section,
                    "text": clause
                })

    return evidence


def skill_has_mandatory_evidence(
    skill,
    evidence
):

    canonical = normalize_skill(skill)
    key = normalize_key(canonical)

    for entry in evidence:

        line = entry["text"]

        known_skills = find_known_skills(line)

        known_keys = {
            normalize_key(item)
            for item in known_skills
        }

        if key in known_keys:
            return True

        # Unknown skills require explicit listing
        # in a dedicated mandatory skills section.

        if entry["section"] == "skills":

            explicit_skills = (
                extract_explicit_skills(line)
            )

            explicit_keys = {
                normalize_key(item)
                for item in explicit_skills
            }

            if key in explicit_keys:
                return True

    return False


# ==========================================
# VALIDATED SKILL MERGING
# ==========================================

def merge_required_skills(
    original_skills,
    ai_skills,
    preferred_skills,
    evidence
):

    merged = normalize_skills(
        original_skills
    )

    existing_keys = {
        normalize_key(skill)
        for skill in merged
    }

    preferred_keys = {
        normalize_key(skill)
        for skill in preferred_skills
    }

    added = []
    rejected = []

    for skill in normalize_skills(ai_skills):

        key = normalize_key(skill)

        if key in existing_keys:
            continue

        if not is_safe_requirement(skill):

            rejected.append({
                "skill": skill,
                "reason": "Unsafe or ambiguous requirement"
            })

            continue

        if key in preferred_keys:

            rejected.append({
                "skill": skill,
                "reason": "Preferred skill, not mandatory"
            })

            continue

        if not skill_has_mandatory_evidence(
            skill,
            evidence
        ):

            rejected.append({
                "skill": skill,
                "reason": (
                    "Insufficient mandatory "
                    "source evidence"
                )
            })

            continue

        merged.append(skill)
        existing_keys.add(key)
        added.append(skill)

    return {
        "skills": merged,
        "addedSkills": added,
        "rejectedSkills": rejected
    }


# ==========================================
# ADDITIONAL REQUIREMENT NORMALIZATION
# ==========================================

def normalize_additional_requirement(value):

    known = find_known_skills(value)

    for canonical, pattern in (
        SEMANTIC_REQUIREMENTS.items()
    ):

        if pattern.search(value):

            known.append(canonical)

    return normalize_skills(known)


def merge_additional_requirements(
    original,
    ai_requirements,
    sections
):

    merged = unique_items(original)

    supported = []

    for line in sections.get("additional", []):

        if not is_safe_requirement(line):
            continue

        supported.extend(
            normalize_additional_requirement(line)
        )

    supported_keys = {
        normalize_key(item)
        for item in supported
    }

    existing_keys = {
        normalize_key(item)
        for item in merged
    }

    added = []
    rejected = []

    for requirement in ai_requirements:

        if not is_safe_requirement(requirement):

            rejected.append(requirement)
            continue

        normalized = (
            normalize_additional_requirement(
                requirement
            )
        )

        if not normalized:

            rejected.append(requirement)
            continue

        for item in normalized:

            key = normalize_key(item)

            if key in existing_keys:
                continue

            if key not in supported_keys:

                rejected.append(item)
                continue

            merged.append(item)
            existing_keys.add(key)
            added.append(item)

    return {
        "requirements": merged,
        "addedRequirements": unique_items(added),
        "rejectedRequirements": unique_items(rejected)
    }


# ==========================================
# PROJECT AND CERTIFICATION SUGGESTIONS
# ==========================================

def collect_preferred_evidence(
    sections,
    category
):

    evidence = []

    for line in sections.get(category, []):

        if not SENSITIVE_PATTERN.search(line):

            evidence.append(line)

    for line in sections.get("preferred", []):

        if SENSITIVE_PATTERN.search(line):
            continue

        if category == "projects":

            if re.search(
                r"\bprojects?\b",
                line,
                re.IGNORECASE
            ):

                evidence.append(line)

        elif category == "certifications":

            if re.search(
                r"\b(?:certification|certifications|"
                r"certificate|certified)\b",
                line,
                re.IGNORECASE
            ):

                evidence.append(line)

    return evidence


def validate_preferred_suggestions(
    suggestions,
    original,
    evidence
):

    accepted = []
    rejected = []

    original_keys = {
        normalize_key(item)
        for item in original
    }

    for suggestion in unique_items(suggestions):

        if normalize_key(suggestion) in original_keys:
            continue

        if not is_safe_requirement(suggestion):

            rejected.append(suggestion)
            continue

        supported = any(
            contains_exact_phrase(
                line,
                suggestion
            )
            for line in evidence
        )

        if supported:

            accepted.append(suggestion)

        else:

            rejected.append(suggestion)

    return {
        "accepted": accepted,
        "rejected": rejected
    }


# ==========================================
# DISCREPANCY DETECTION
# ==========================================

def detect_discrepancies(
    original_job,
    ai_job
):

    discrepancies = []

    for field in [
        "title",
        "requiredExperience",
        "requiredEducation"
    ]:

        original_value = original_job[field]
        ai_value = ai_job[field]

        if isinstance(original_value, str):

            same = (
                normalize_key(original_value)
                == normalize_key(ai_value)
            )

        else:

            same = original_value == ai_value

        if not same:

            discrepancies.append({
                "field": field,
                "ruleBasedValue": original_value,
                "aiSuggestedValue": ai_value,
                "requiresReview": True
            })

    return discrepancies


# ==========================================
# HYBRID JOB DESCRIPTION PARSER
# ==========================================

def parse_job_description_hybrid(
    job_text,
    use_ai=False
):

    original = parse_job_description(job_text)

    job = AIJobData.model_validate(
        original["job"]
    ).model_dump()

    warnings = list(original["warnings"])

    preferred_skills = normalize_skills(
        original["preferredSkills"]
    )

    metadata = {
        "aiRequested": use_ai,
        "aiUsed": False,
        "aiFallback": False,
        "model": None,
        "durationSeconds": 0,
        "schemaValidated": False,
        "sourceValidated": False,
        "skillEvidenceChecked": False,
        "originalSkillCount": len(
            job["requiredSkills"]
        ),
        "finalSkillCount": len(
            job["requiredSkills"]
        ),
        "addedSkills": [],
        "rejectedSkills": [],
        "addedAdditionalRequirements": [],
        "rejectedAdditionalRequirements": [],
        "error": None
    }

    result = {
        "job": job,
        "preferredSkills": preferred_skills,
        "warnings": warnings,
        "extractionMethod": "rule_based",
        "requiresReview": True,
        "discrepancies": [],
        "suggestions": {
            "preferredProjects": [],
            "preferredCertifications": []
        },
        "aiMetadata": metadata
    }

    if not use_ai:

        return result

    # ======================================
    # AI EXTRACTION WITH AUTOMATIC FALLBACK
    # ======================================

    try:

        ai_result = extract_job_with_ai(
            job_text
        )

    except AIServiceError as error:

        metadata["aiFallback"] = True
        metadata["error"] = str(error)

        warnings.append(
            "AI-assisted extraction was unavailable. "
            "Standard extraction results are provided."
        )

        result["warnings"] = unique_items(
            warnings
        )

        return result

    ai_job = ai_result["job"]

    sections = extract_job_sections(
        job_text
    )

    evidence = collect_mandatory_evidence(
        sections
    )

    # ======================================
    # REQUIRED SKILL VALIDATION
    # ======================================

    skill_result = merge_required_skills(
        job["requiredSkills"],
        ai_job["requiredSkills"],
        preferred_skills,
        evidence
    )

    job["requiredSkills"] = (
        skill_result["skills"]
    )

    # ======================================
    # ADDITIONAL REQUIREMENT VALIDATION
    # ======================================

    additional_result = (
        merge_additional_requirements(
            job["additionalRequirements"],
            ai_job["additionalRequirements"],
            sections
        )
    )

    job["additionalRequirements"] = (
        additional_result["requirements"]
    )

    # ======================================
    # CRITICAL FIELD COMPARISON
    # ======================================

    discrepancies = detect_discrepancies(
        original["job"],
        ai_job
    )

    if discrepancies:

        warnings.append(
            "AI and standard extraction disagree "
            "on one or more important job requirements. "
            "Confirm these fields before ranking."
        )

    # ======================================
    # PROJECT AND CERTIFICATION SUGGESTIONS
    # ======================================

    project_result = (
        validate_preferred_suggestions(
            ai_job["preferredProjects"],
            job["preferredProjects"],
            collect_preferred_evidence(
                sections,
                "projects"
            )
        )
    )

    certification_result = (
        validate_preferred_suggestions(
            ai_job["preferredCertifications"],
            job["preferredCertifications"],
            collect_preferred_evidence(
                sections,
                "certifications"
            )
        )
    )

    result["suggestions"] = {
        "preferredProjects":
            project_result["accepted"],

        "preferredCertifications":
            certification_result["accepted"]
    }

    if (
        project_result["accepted"]
        or certification_result["accepted"]
    ):

        warnings.append(
            "Alternative project or certification "
            "wording is available for recruiter review."
        )

    if (
        project_result["rejected"]
        or certification_result["rejected"]
    ):

        warnings.append(
            "Some AI project or certification "
            "suggestions lacked sufficient evidence."
        )

    # ======================================
    # WARNINGS
    # ======================================

    if skill_result["rejectedSkills"]:

        warnings.append(
            "Some AI-suggested mandatory skills "
            "were excluded because their requirement "
            "status could not be confirmed."
        )

    if additional_result["rejectedRequirements"]:

        warnings.append(
            "Some AI-suggested additional requirements "
            "could not be confirmed."
        )

    # ======================================
    # FINAL SCHEMA VALIDATION
    # ======================================

    validated_job = AIJobData.model_validate(
        job
    ).model_dump()

    metadata.update({
        "aiUsed": True,

        "model":
            ai_result["aiMetadata"]["model"],

        "durationSeconds":
            ai_result["aiMetadata"]["durationSeconds"],

        "schemaValidated": True,

        "sourceValidated": False,

        "skillEvidenceChecked": True,

        "finalSkillCount": len(
            validated_job["requiredSkills"]
        ),

        "addedSkills":
            skill_result["addedSkills"],

        "rejectedSkills":
            skill_result["rejectedSkills"],

        "addedAdditionalRequirements":
            additional_result["addedRequirements"],

        "rejectedAdditionalRequirements":
            additional_result["rejectedRequirements"]
    })

    result.update({
        "job": validated_job,
        "warnings": unique_items(warnings),
        "extractionMethod": "hybrid",
        "discrepancies": discrepancies
    })

    return result


# ==========================================
# STANDALONE HYBRID TEST
# ==========================================

if __name__ == "__main__":

    import json

    sample_job = """
    Python Backend Developer

    REQUIRED QUALIFICATIONS

    Python, FastAPI and PostgreSQL.
    2-4 years of professional experience.
    Bachelor's degree in Computer Science or IT.

    PREFERRED QUALIFICATIONS

    Docker and AWS knowledge.
    REST API development projects.
    AWS certification.

    ADDITIONAL REQUIREMENTS

    Strong communication skills.
    Ability to work in a team.

    ABOUT THE COMPANY

    Our company uses React, Kubernetes
    and JavaScript.
    """

    print("=" * 60)
    print("HYBRID JOB DESCRIPTION EXTRACTION")
    print("=" * 60)

    result = parse_job_description_hybrid(
        sample_job,
        use_ai=True
    )

    print(
        json.dumps(
            result,
            indent=4,
            ensure_ascii=False
        )
    )

    print("=" * 60)
