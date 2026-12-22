
import json

from copy import deepcopy
from unittest.mock import patch

from backend.hybrid_job_parser import (
    parse_job_description_hybrid
)

from backend.ai_service import AIServiceError
from backend.ai_job_parser import extract_job_with_ai


SAMPLE_JOB = """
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


VALID_AI_JOB = {
    "title": "Python Backend Developer",

    "requiredSkills": [
        "Python",
        "FastAPI",
        "PostgreSQL"
    ],

    "requiredExperience": 2.0,

    "requiredEducation": "Bachelor",

    "preferredProjects": [
        "REST API Development"
    ],

    "preferredCertifications": [
        "AWS certification"
    ],

    "additionalRequirements": [
        "Strong communication skills",
        "Ability to work in a team"
    ]
}


passed = 0
failed = 0
failed_tests = []


def check(name, condition):

    global passed, failed

    if condition:

        passed += 1
        print(f"PASS: {name}")

    else:

        failed += 1
        failed_tests.append(name)
        print(f"FAIL: {name}")


def mock_ai_response(job):

    return {
        "job": deepcopy(job),

        "aiMetadata": {
            "model": "qwen3:1.7b",
            "durationSeconds": 1.0,
            "generatedTokens": 100,
            "schemaValidated": True,
            "sourceValidated": False,
            "extractionMethod": "ai",
            "requiresReview": True
        }
    }


def run_mocked_hybrid(job):

    with patch(
        "backend.hybrid_job_parser.extract_job_with_ai",
        return_value=mock_ai_response(job)
    ):

        return parse_job_description_hybrid(
            SAMPLE_JOB,
            use_ai=True
        )


def rejected_skill_names(result):

    return {
        item["skill"]
        for item in result["aiMetadata"]["rejectedSkills"]
    }


# ==========================================
# SCENARIO 1: STANDARD EXTRACTION
# ==========================================

print("\nSCENARIO 1: Standard extraction")

with patch(
    "backend.hybrid_job_parser.extract_job_with_ai"
) as mocked_ai:

    standard = parse_job_description_hybrid(
        SAMPLE_JOB,
        use_ai=False
    )

    check(
        "AI is not called in standard mode",
        mocked_ai.call_count == 0
    )

check(
    "Standard extraction method",
    standard["extractionMethod"] == "rule_based"
)

check(
    "AI requested is false",
    standard["aiMetadata"]["aiRequested"] is False
)

check(
    "Correct standard mandatory skills",
    set(standard["job"]["requiredSkills"])
    == {"Python", "FastAPI", "PostgreSQL"}
)

check(
    "Standard preferred skills preserved",
    set(standard["preferredSkills"])
    == {"Docker", "AWS"}
)


# ==========================================
# SCENARIO 2: VALID AI RESPONSE
# ==========================================

print("\nSCENARIO 2: Valid AI response")

result = run_mocked_hybrid(VALID_AI_JOB)

check(
    "Hybrid extraction method",
    result["extractionMethod"] == "hybrid"
)

check(
    "AI used successfully",
    result["aiMetadata"]["aiUsed"] is True
)

check(
    "No fallback",
    result["aiMetadata"]["aiFallback"] is False
)

check(
    "Schema validated",
    result["aiMetadata"]["schemaValidated"] is True
)

check(
    "No discrepancies",
    result["discrepancies"] == []
)

check(
    "Additional requirements normalized",
    set(result["job"]["additionalRequirements"])
    == {"Communication", "Teamwork"}
)

check(
    "No duplicate mandatory skills",
    len(result["job"]["requiredSkills"]) == 3
)

check(
    "Project wording suggestion accepted",
    "REST API Development"
    in result["suggestions"]["preferredProjects"]
)

check(
    "Original project wording preserved",
    result["job"]["preferredProjects"]
    == standard["job"]["preferredProjects"]
)


# ==========================================
# SCENARIO 3: HALLUCINATED SKILLS
# ==========================================

print("\nSCENARIO 3: Hallucinated skills")

ai_job = deepcopy(VALID_AI_JOB)

ai_job["requiredSkills"].extend([
    "Rust",
    "TensorFlow",
    "Blockchain"
])

result = run_mocked_hybrid(ai_job)

check(
    "Hallucinated skills excluded",
    set(result["job"]["requiredSkills"])
    == {"Python", "FastAPI", "PostgreSQL"}
)

check(
    "All hallucinated skills recorded",
    {"Rust", "TensorFlow", "Blockchain"}
    <= rejected_skill_names(result)
)

check(
    "Unsupported skills warning generated",
    any(
        "AI-suggested mandatory skills" in warning
        for warning in result["warnings"]
    )
)


# ==========================================
# SCENARIO 4: PREFERRED SKILL PROMOTION
# ==========================================

print("\nSCENARIO 4: Preferred skill promotion")

ai_job = deepcopy(VALID_AI_JOB)

ai_job["requiredSkills"].extend([
    "Docker",
    "AWS"
])

result = run_mocked_hybrid(ai_job)

check(
    "Preferred skills not promoted",
    set(result["job"]["requiredSkills"])
    == {"Python", "FastAPI", "PostgreSQL"}
)

check(
    "Preferred skills remain separate",
    set(result["preferredSkills"])
    == {"Docker", "AWS"}
)

check(
    "Incorrectly promoted skills rejected",
    {"Docker", "AWS"}
    <= rejected_skill_names(result)
)


# ==========================================
# SCENARIO 5: COMPANY TECHNOLOGIES
# ==========================================

print("\nSCENARIO 5: Company technologies")

ai_job = deepcopy(VALID_AI_JOB)

ai_job["requiredSkills"].extend([
    "React",
    "Kubernetes",
    "JavaScript"
])

result = run_mocked_hybrid(ai_job)

check(
    "Company technologies excluded",
    set(result["job"]["requiredSkills"])
    == {"Python", "FastAPI", "PostgreSQL"}
)

check(
    "Company technologies recorded as rejected",
    {"React", "Kubernetes", "JavaScript"}
    <= rejected_skill_names(result)
)


# ==========================================
# SCENARIO 6: CRITICAL FIELD DISCREPANCIES
# ==========================================

print("\nSCENARIO 6: Critical field discrepancies")

ai_job = deepcopy(VALID_AI_JOB)

ai_job["title"] = "Senior Software Architect"
ai_job["requiredExperience"] = 8.0
ai_job["requiredEducation"] = "PhD"

result = run_mocked_hybrid(ai_job)

check(
    "Original title preserved",
    result["job"]["title"]
    == "Python Backend Developer"
)

check(
    "Original experience preserved",
    result["job"]["requiredExperience"] == 2.0
)

check(
    "Original education preserved",
    result["job"]["requiredEducation"] == "Bachelor"
)

check(
    "All three discrepancies recorded",
    {
        item["field"]
        for item in result["discrepancies"]
    }
    == {
        "title",
        "requiredExperience",
        "requiredEducation"
    }
)


# ==========================================
# SCENARIO 7: UNSUPPORTED QUALIFICATIONS
# ==========================================

print("\nSCENARIO 7: Unsupported qualifications")

ai_job = deepcopy(VALID_AI_JOB)

ai_job["additionalRequirements"].extend([
    "Leadership",
    "Project Management",
    "Female candidates only"
])

result = run_mocked_hybrid(ai_job)

check(
    "Unsupported additional requirements excluded",
    set(result["job"]["additionalRequirements"])
    == {"Communication", "Teamwork"}
)

check(
    "Unsupported requirements recorded",
    {
        "Leadership",
        "Project Management",
        "Female candidates only"
    }
    <= set(
        result["aiMetadata"][
            "rejectedAdditionalRequirements"
        ]
    )
)


# ==========================================
# SCENARIO 8: INVENTED PROJECTS AND CERTIFICATES
# ==========================================

print("\nSCENARIO 8: Invented projects and certificates")

ai_job = deepcopy(VALID_AI_JOB)

ai_job["preferredProjects"].append(
    "Blockchain Payment System"
)

ai_job["preferredCertifications"].append(
    "Google Professional Cloud Architect"
)

result = run_mocked_hybrid(ai_job)

check(
    "Invented project excluded",
    "Blockchain Payment System"
    not in result["suggestions"]["preferredProjects"]
)

check(
    "Invented certification excluded",
    "Google Professional Cloud Architect"
    not in result["suggestions"][
        "preferredCertifications"
    ]
)

check(
    "Original certifications preserved",
    result["job"]["preferredCertifications"]
    == standard["job"]["preferredCertifications"]
)


# ==========================================
# SCENARIO 9: SKILL ALIASES
# ==========================================

print("\nSCENARIO 9: Skill aliases")

ai_job = deepcopy(VALID_AI_JOB)

ai_job["requiredSkills"] = [
    "Python",
    "Fast API",
    "Postgres",
    "PostgreSQL"
]

result = run_mocked_hybrid(ai_job)

check(
    "Aliases normalized without duplicates",
    set(result["job"]["requiredSkills"])
    == {"Python", "FastAPI", "PostgreSQL"}
)

check(
    "Correct final skill count",
    result["aiMetadata"]["finalSkillCount"] == 3
)

check(
    "No false additional skills",
    result["aiMetadata"]["addedSkills"] == []
)


# ==========================================
# SCENARIO 10: AI SERVICE FAILURE
# ==========================================

print("\nSCENARIO 10: AI service failure")

with patch(
    "backend.hybrid_job_parser.extract_job_with_ai",
    side_effect=AIServiceError(
        "Unable to connect to Ollama."
    )
):

    result = parse_job_description_hybrid(
        SAMPLE_JOB,
        use_ai=True
    )

check(
    "Fallback activated",
    result["aiMetadata"]["aiFallback"] is True
)

check(
    "AI used is false during fallback",
    result["aiMetadata"]["aiUsed"] is False
)

check(
    "Fallback extraction method",
    result["extractionMethod"] == "rule_based"
)

check(
    "Fallback job matches standard extraction",
    result["job"] == standard["job"]
)

check(
    "Fallback error recorded",
    result["aiMetadata"]["error"]
    == "Unable to connect to Ollama."
)

check(
    "Fallback warning generated",
    any(
        "AI-assisted extraction was unavailable"
        in warning
        for warning in result["warnings"]
    )
)


# ==========================================
# SCENARIO 11: INVALID AI JSON
# ==========================================

print("\nSCENARIO 11: Invalid AI JSON")

with patch(
    "backend.ai_job_parser.generate_ai_response",
    return_value={
        "response": "Invalid JSON response",
        "model": "qwen3:1.7b",
        "durationSeconds": 1.0,
        "generatedTokens": 10
    }
):

    result = parse_job_description_hybrid(
        SAMPLE_JOB,
        use_ai=True
    )

check(
    "Invalid JSON activates fallback",
    result["aiMetadata"]["aiFallback"] is True
)

check(
    "Invalid JSON preserves standard results",
    result["job"] == standard["job"]
)


# ==========================================
# SCENARIO 12: INVALID AI SCHEMA
# ==========================================

print("\nSCENARIO 12: Invalid AI schema")

invalid_job = deepcopy(VALID_AI_JOB)

invalid_job["requiredExperience"] = -5

with patch(
    "backend.ai_job_parser.generate_ai_response",
    return_value={
        "response": json.dumps(invalid_job),
        "model": "qwen3:1.7b",
        "durationSeconds": 1.0,
        "generatedTokens": 100
    }
):

    result = parse_job_description_hybrid(
        SAMPLE_JOB,
        use_ai=True
    )

check(
    "Invalid schema activates fallback",
    result["aiMetadata"]["aiFallback"] is True
)

check(
    "Negative AI experience rejected",
    result["job"]["requiredExperience"] == 2.0
)


# ==========================================
# SCENARIO 13: AI INPUT VALIDATION
# ==========================================

print("\nSCENARIO 13: AI input validation")

try:

    extract_job_with_ai("   ")

except ValueError:

    check("Empty AI input rejected", True)

else:

    check("Empty AI input rejected", False)


try:

    extract_job_with_ai("A" * 12001)

except AIServiceError:

    check("Oversized AI input rejected", True)

else:

    check("Oversized AI input rejected", False)


# ==========================================
# SCENARIO 14: REVIEW AND VALIDATION STATUS
# ==========================================

print("\nSCENARIO 14: Review and validation status")

result = run_mocked_hybrid(VALID_AI_JOB)

check(
    "Recruiter review remains mandatory",
    result["requiresReview"] is True
)

check(
    "Full source validation not falsely claimed",
    result["aiMetadata"]["sourceValidated"] is False
)

check(
    "Skill evidence check recorded",
    result["aiMetadata"]["skillEvidenceChecked"] is True
)


# ==========================================
# FINAL RESULTS
# ==========================================

total = passed + failed

print("\n" + "=" * 65)
print("FINAL HYBRID JOB PARSER TEST RESULTS")
print("=" * 65)

print(f"Total checks: {total}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")

print(
    f"Pass rate: {passed / total * 100:.2f}%"
)

if failed_tests:

    print("\nFAILED CHECKS:")

    print(
        json.dumps(
            failed_tests,
            indent=4
        )
    )

print("=" * 65)

raise SystemExit(1 if failed else 0)
