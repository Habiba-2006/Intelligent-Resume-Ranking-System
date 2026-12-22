import pytest

from backend import main


# ---------------------------------------
# SIMULATED RESUME PROCESSING
# ---------------------------------------

def process_candidate(
    monkeypatch,
    original_skills,
    added_skills=None,
    rejected_skills=None,
    use_ai=True,
    fallback=False
):

    added_skills = list(added_skills or [])
    rejected_skills = list(rejected_skills or [])
    original_skills = list(original_skills)

    raw_skills = original_skills + added_skills

    ai_used = use_ai and not fallback

    def fake_extract(filename, file_content):

        return {
            "filename": filename,
            "extractedText": "Simulated resume text"
        }

    def fake_parse(resume_text, use_ai=False):

        return {
            "name": "Test Candidate",
            "skills": list(raw_skills),
            "experience": 3,
            "education": "Bachelor",
            "projects": [],
            "certifications": [],
            "additionalQualifications": [],
            "warnings": [],
            "aiMetadata": {
                "extractionMethod": (
                    "hybrid" if ai_used
                    else "rule_based"
                ),
                "aiRequested": use_ai,
                "aiUsed": ai_used,
                "aiFallback": fallback,
                "model": (
                    "qwen3:1.7b" if ai_used
                    else None
                ),
                "durationSeconds": (
                    2.5 if ai_used else 0
                ),
                "originalSkillCount": len(
                    original_skills
                ),
                "finalSkillCount": len(
                    raw_skills
                ),
                "addedSkills": list(
                    added_skills
                ),
                "rejectedSkills": list(
                    rejected_skills
                ),
                "experiencePreserved": True,
                "educationPreserved": True
            }
        }

    monkeypatch.setattr(
        main,
        "extract_resume_text",
        fake_extract
    )

    monkeypatch.setattr(
        main,
        "parse_resume_hybrid",
        fake_parse
    )

    extraction, candidate = (
        main.process_resume_document(
            "test_resume.pdf",
            b"simulated document",
            use_ai=use_ai
        )
    )

    return candidate


# ---------------------------------------
# GROUP 1: NORMALIZATION AND ALIASES
# ---------------------------------------

@pytest.mark.parametrize(
    "original,added,expected_skills,expected_added",
    [
        (
            ["REST API"],
            ["REST APIs"],
            ["REST API"],
            []
        ),
        (
            ["Python"],
            ["Python3"],
            ["Python"],
            []
        ),
        (
            ["JavaScript"],
            ["JS"],
            ["JavaScript"],
            []
        ),
        (
            ["PostgreSQL"],
            ["Postgres"],
            ["PostgreSQL"],
            []
        ),
        (
            ["React"],
            ["ReactJS", "React.js", "React JS"],
            ["React"],
            []
        ),
        (
            ["Python"],
            ["Docker"],
            ["Python", "Docker"],
            ["Docker"]
        ),
        (
            ["Python"],
            ["JS", "JavaScript", "ECMAScript"],
            ["Python", "JavaScript"],
            ["JavaScript"]
        ),
        (
            ["Python"],
            ["Docker", "Redis"],
            ["Python", "Docker", "Redis"],
            ["Docker", "Redis"]
        ),
        (
            ["React", "Python"],
            ["ReactJS", "Python3", "Docker"],
            ["React", "Python", "Docker"],
            ["Docker"]
        ),
        (
            [],
            ["JS", "JavaScript", "Docker"],
            ["JavaScript", "Docker"],
            ["JavaScript", "Docker"]
        ),
        (
            ["Docker"],
            ["docker", "DOCKER"],
            ["Docker"],
            []
        ),
        (
            ["Python", "Python3", "JS"],
            ["JavaScript", "Docker"],
            ["Python", "JavaScript", "Docker"],
            ["Docker"]
        ),
        (
            ["C++"],
            ["CPP", "C Sharp"],
            ["C++", "C#"],
            ["C#"]
        ),
        (
            ["REST API"],
            ["RESTful APIs", "Fast API"],
            ["REST API", "FastAPI"],
            ["FastAPI"]
        ),
        (
            [],
            [],
            [],
            []
        )
    ]
)
def test_normalized_ai_discoveries(
    monkeypatch,
    original,
    added,
    expected_skills,
    expected_added
):

    candidate = process_candidate(
        monkeypatch,
        original,
        added
    )

    metadata = candidate["aiMetadata"]

    assert candidate["skills"] == expected_skills

    assert metadata["addedSkills"] == expected_added

    assert metadata["finalSkillCount"] == len(
        expected_skills
    )

    assert (
        metadata["finalSkillCount"]
        - metadata["originalSkillCount"]
        == len(expected_added)
    )

    assert metadata["rawOriginalSkillCount"] == len(
        original
    )

    assert metadata["rawFinalSkillCount"] == (
        len(original) + len(added)
    )

    assert metadata["rawAddedSkills"] == added


# ---------------------------------------
# GROUP 2: PROCESSING MODES
# ---------------------------------------

def test_fast_extraction(monkeypatch):

    candidate = process_candidate(
        monkeypatch,
        ["Python", "Python3", "JS"],
        use_ai=False
    )

    metadata = candidate["aiMetadata"]

    assert candidate["skills"] == [
        "Python",
        "JavaScript"
    ]

    assert metadata["aiRequested"] is False
    assert metadata["aiUsed"] is False
    assert metadata["aiFallback"] is False

    assert metadata["originalSkillCount"] == 2
    assert metadata["finalSkillCount"] == 2
    assert metadata["addedSkills"] == []

    assert metadata["extractionMethod"] == (
        "rule_based"
    )


def test_ai_fallback(monkeypatch):

    candidate = process_candidate(
        monkeypatch,
        ["REST API", "REST APIs", "Python"],
        use_ai=True,
        fallback=True
    )

    metadata = candidate["aiMetadata"]

    assert candidate["skills"] == [
        "REST API",
        "Python"
    ]

    assert metadata["aiRequested"] is True
    assert metadata["aiUsed"] is False
    assert metadata["aiFallback"] is True

    assert metadata["originalSkillCount"] == 2
    assert metadata["finalSkillCount"] == 2
    assert metadata["addedSkills"] == []


def test_rejected_skills_preserved(monkeypatch):

    candidate = process_candidate(
        monkeypatch,
        ["Python"],
        ["Docker"],
        rejected_skills=[
            "Kubernetes",
            "AWS"
        ]
    )

    metadata = candidate["aiMetadata"]

    assert candidate["skills"] == [
        "Python",
        "Docker"
    ]

    assert metadata["addedSkills"] == [
        "Docker"
    ]

    assert metadata["rejectedSkills"] == [
        "Kubernetes",
        "AWS"
    ]

    assert "Kubernetes" not in candidate["skills"]
    assert "AWS" not in candidate["skills"]


# ---------------------------------------
# GROUP 3: METADATA INTEGRITY
# ---------------------------------------

def test_raw_metadata_preserved(monkeypatch):

    candidate = process_candidate(
        monkeypatch,
        ["Python", "Python3", "REST API"],
        ["REST APIs", "JS", "JavaScript"]
    )

    metadata = candidate["aiMetadata"]

    assert metadata["rawOriginalSkillCount"] == 3
    assert metadata["rawFinalSkillCount"] == 6

    assert metadata["rawAddedSkills"] == [
        "REST APIs",
        "JS",
        "JavaScript"
    ]

    assert metadata["originalSkillCount"] == 2
    assert metadata["finalSkillCount"] == 3

    assert metadata["addedSkills"] == [
        "JavaScript"
    ]


def test_normalization_metadata(monkeypatch):

    candidate = process_candidate(
        monkeypatch,
        ["Python", "Python3"],
        ["JS", "JavaScript"]
    )

    metadata = candidate["aiMetadata"]

    assert metadata["skillNormalization"] == {
        "beforeCount": 4,
        "afterCount": 2,
        "applied": True
    }


def test_non_skill_fields_preserved(monkeypatch):

    candidate = process_candidate(
        monkeypatch,
        ["Python"],
        ["Docker"]
    )

    assert candidate["name"] == "Test Candidate"
    assert candidate["experience"] == 3
    assert candidate["education"] == "Bachelor"
    assert candidate["projects"] == []
    assert candidate["certifications"] == []
    assert candidate["warnings"] == []

    metadata = candidate["aiMetadata"]

    assert metadata["experiencePreserved"] is True
    assert metadata["educationPreserved"] is True


def test_ranking_skill_input_unchanged(monkeypatch):

    original = [
        "Python",
        "Python3",
        "REST API",
        "JS"
    ]

    added = [
        "REST APIs",
        "JavaScript",
        "Docker"
    ]

    previous_normalized_result = (
        main.normalize_skills(original + added)
    )

    candidate = process_candidate(
        monkeypatch,
        original,
        added
    )

    assert candidate["skills"] == (
        previous_normalized_result
    )


# ---------------------------------------
# GROUP 4: AGGREGATE AI SUMMARY
# ---------------------------------------

def test_summary_aliases_not_counted(monkeypatch):

    candidate = process_candidate(
        monkeypatch,
        ["REST API"],
        ["REST APIs"]
    )

    summary = main.build_ai_summary(
        [candidate],
        use_ai=True
    )

    assert summary["additionalSkillsDiscovered"] == 0
    assert summary["aiProcessedResumes"] == 1
    assert summary["processingMode"] == "hybrid"


def test_summary_real_discoveries(monkeypatch):

    first = process_candidate(
        monkeypatch,
        ["Python"],
        ["Docker", "JS", "JavaScript"]
    )

    second = process_candidate(
        monkeypatch,
        ["React"],
        ["ReactJS", "Redis"]
    )

    summary = main.build_ai_summary(
        [first, second],
        use_ai=True
    )

    assert summary["additionalSkillsDiscovered"] == 3
    assert summary["totalResumes"] == 2
    assert summary["aiProcessedResumes"] == 2
    assert summary["processingMode"] == "hybrid"


def test_summary_mixed_processing(monkeypatch):

    first = process_candidate(
        monkeypatch,
        ["Python"],
        ["Docker"]
    )

    second = process_candidate(
        monkeypatch,
        ["React", "ReactJS"],
        use_ai=True,
        fallback=True
    )

    summary = main.build_ai_summary(
        [first, second],
        use_ai=True
    )

    assert summary["processingMode"] == "mixed"
    assert summary["totalResumes"] == 2
    assert summary["aiProcessedResumes"] == 1
    assert summary["fallbackResumes"] == 1
    assert summary["ruleBasedResumes"] == 1
    assert summary["additionalSkillsDiscovered"] == 1


def test_summary_fast_processing(monkeypatch):

    candidate = process_candidate(
        monkeypatch,
        ["Python", "Python3"],
        use_ai=False
    )

    summary = main.build_ai_summary(
        [candidate],
        use_ai=False
    )

    assert summary["processingMode"] == "rule_based"
    assert summary["additionalSkillsDiscovered"] == 0
    assert summary["aiProcessedResumes"] == 0
    assert summary["ruleBasedResumes"] == 1


def test_summary_fallback_processing(monkeypatch):

    candidate = process_candidate(
        monkeypatch,
        ["Python"],
        use_ai=True,
        fallback=True
    )

    summary = main.build_ai_summary(
        [candidate],
        use_ai=True
    )

    assert summary["processingMode"] == "fallback"
    assert summary["fallbackResumes"] == 1
    assert summary["additionalSkillsDiscovered"] == 0


def test_summary_rejected_skills(monkeypatch):

    candidate = process_candidate(
        monkeypatch,
        ["Python"],
        ["Docker"],
        rejected_skills=["AWS", "Kubernetes"]
    )

    summary = main.build_ai_summary(
        [candidate],
        use_ai=True
    )

    assert summary["rejectedAISkills"] == 2
    assert summary["additionalSkillsDiscovered"] == 1


def test_summary_model_and_duration(monkeypatch):

    first = process_candidate(
        monkeypatch,
        ["Python"],
        ["Docker"]
    )

    second = process_candidate(
        monkeypatch,
        ["React"],
        ["Redis"]
    )

    summary = main.build_ai_summary(
        [first, second],
        use_ai=True
    )

    assert summary["models"] == [
        "qwen3:1.7b"
    ]

    assert summary["totalAIDurationSeconds"] == 5.0

    assert summary["skillNormalizationApplied"] is True