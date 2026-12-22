from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated

import json
import logging
import subprocess
import threading
import psycopg

from starlette.concurrency import run_in_threadpool

from fastapi import (
    FastAPI,
    HTTPException,
    UploadFile,
    File,
    Form,
    Query
)

from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi

from pydantic import (
    BaseModel,
    Field,
    ValidationError,
    field_validator,
    model_validator
)

from backend.resume_extractor import (
    extract_resume_text,
    MAX_FILE_SIZE
)

from backend.hybrid_resume_parser import (
    parse_resume_hybrid
)

from backend.skill_normalizer import (
    normalize_skills
)

from backend.ai_service import check_ai_status

from backend.report_routes import router as report_router
from backend.job_description_routes import (
    create_job_description_router
)

from backend.progress_tracker import (
    create_progress,
    update_progress,
    complete_progress,
    fail_progress,
    get_progress,
    validate_request_id
)

from backend.database import get_connection

from fastapi.responses import Response

from backend.photo_extractor import extract_resume_photo

from backend.photo_repository import (
    get_candidate_photo
)

from backend.ranking_repository import (
    save_ranking_session,
    get_ranking_history,
    get_ranking_session,
    delete_ranking_session,
    get_dashboard_stats
)

from backend.candidate_repository import (
    get_candidates,
    get_candidate_details,
    get_candidate_statistics
)


logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent.parent

ENGINE_PATH = (
    BASE_DIR
    / "dsa-engine"
    / "ranking_engine.exe"
)

MAX_RESUMES = 20

# Allow only one AI extraction at a time
# within this backend process.
AI_PROCESSING_LOCK = threading.Lock()


app = FastAPI(
    title="Intelligent Resume Ranking System",
    description=(
        "AI-assisted resume extraction connected "
        "to a C++ DSA ranking engine."
    ),
    version="1.14.0"
)





# ---------------------------------------
# DATA MODELS
# ---------------------------------------

class ScoreWeights(BaseModel):

    skills: float = Field(
        default=35, ge=0, le=100
    )

    experience: float = Field(
        default=25, ge=0, le=100
    )

    projects: float = Field(
        default=20, ge=0, le=100
    )

    education: float = Field(
        default=10, ge=0, le=100
    )

    certifications: float = Field(
        default=5, ge=0, le=100
    )

    additionalRequirements: float = Field(
        default=5, ge=0, le=100
    )


class JobData(BaseModel):

    title: str = Field(min_length=1)

    requiredSkills: list[str] = Field(
        default_factory=list
    )

    requiredExperience: float = Field(
        default=0, ge=0
    )

    requiredEducation: str = ""

    preferredProjects: list[str] = Field(
        default_factory=list
    )

    preferredCertifications: list[str] = Field(
        default_factory=list
    )

    additionalRequirements: list[str] = Field(
        default_factory=list
    )

    weights: ScoreWeights = Field(
        default_factory=ScoreWeights
    )

    @field_validator("requiredSkills")
    @classmethod
    def normalize_required_skills(
        cls,
        values: list[str]
    ):

        return normalize_skills(values)


class CandidateData(BaseModel):

    id: int

    name: str = Field(min_length=1)

    email: str | None = Field(
        default=None, max_length=255, exclude=True
    )

    phone: str | None = Field(
        default=None, max_length=50, exclude=True
    )

    skills: list[str] = Field(
        default_factory=list
    )

    experience: float = Field(
        default=0, ge=0
    )

    education: str = ""

    educationDetails: dict = Field(
        default_factory=dict, exclude=True
    )

    projects: list[str] = Field(
        default_factory=list
    )

    certifications: list[str] = Field(
        default_factory=list
    )

    additionalQualifications: list[str] = Field(
        default_factory=list
    )

    @field_validator("skills")
    @classmethod
    def normalize_candidate_skills(
        cls,
        values: list[str]
    ):

        return normalize_skills(values)


class RankingRequest(BaseModel):

    job: JobData

    candidates: list[CandidateData]

    topK: int = Field(
        default=3, ge=0
    )

    @model_validator(mode="after")
    def validate_ranking_request(self):

        candidate_ids = [
            candidate.id
            for candidate in self.candidates
        ]

        if len(candidate_ids) != len(
            set(candidate_ids)
        ):

            raise ValueError(
                "Candidate IDs must be unique."
            )

        job = self.job
        weights = job.weights

        active_categories = {

            "skills": any(
                skill.strip()
                for skill in job.requiredSkills
            ),

            "experience":
                job.requiredExperience > 0,

            "projects": any(
                project.strip()
                for project in job.preferredProjects
            ),

            "education": bool(
                job.requiredEducation.strip()
            ),

            "certifications": any(
                cert.strip()
                for cert in job.preferredCertifications
            ),

            "additionalRequirements": any(
                requirement.strip()
                for requirement
                in job.additionalRequirements
            )
        }

        if not any(active_categories.values()):

            raise ValueError(
                "The job must specify at least one "
                "evaluation requirement."
            )

        active_weight = sum(
            getattr(weights, category)
            for category, is_active
            in active_categories.items()
            if is_active
        )

        if active_weight <= 0:

            raise ValueError(
                "At least one applicable scoring "
                "category must have a positive weight."
            )

        return self


# ---------------------------------------
# AI-ASSISTED RESUME PROCESSING
# ---------------------------------------

def process_resume_document(
    filename: str,
    file_content: bytes,
    use_ai: bool = False
):

    extraction_result = extract_resume_text(
        filename,
        file_content
    )

    resume_text = extraction_result[
        "extractedText"
    ]

    if use_ai:

        # Prevent simultaneous AI inference
        # requests within this backend process.

        with AI_PROCESSING_LOCK:

            parsed = parse_resume_hybrid(
                resume_text,
                use_ai=True
            )

    else:

        parsed = parse_resume_hybrid(
            resume_text,
            use_ai=False
        )

    # Reconcile AI discovery metadata after skill normalization.
    # Phase 19.2

    metadata = parsed["aiMetadata"]

    raw_skills = list(parsed["skills"])

    raw_original_count = metadata["originalSkillCount"]

    raw_original_skills = raw_skills[:raw_original_count]

    normalized_original_skills = normalize_skills(
        raw_original_skills
    )

    normalized_final_skills = normalize_skills(
        raw_skills
    )

    from backend.skill_normalizer import normalize_key

    original_keys = {
        normalize_key(skill)
        for skill in normalized_original_skills
    }

    normalized_added_skills = [
        skill
        for skill in normalized_final_skills
        if normalize_key(skill) not in original_keys
    ]

    # Preserve pre-normalization metadata for diagnostics.

    metadata["rawOriginalSkillCount"] = raw_original_count

    metadata["rawFinalSkillCount"] = len(raw_skills)

    metadata["rawAddedSkills"] = list(
        metadata.get("addedSkills", [])
    )

    # Record actual unique skills after normalization.

    metadata["originalSkillCount"] = len(
        normalized_original_skills
    )

    metadata["finalSkillCount"] = len(
        normalized_final_skills
    )

    metadata["addedSkills"] = normalized_added_skills

    # Normalize extracted skills before
    # sending them to the C++ ranking engine.

    original_skills = list(
        parsed["skills"]
    )

    parsed["skills"] = normalize_skills(
        original_skills
    )

    parsed["aiMetadata"][
        "skillNormalization"
    ] = {
        "beforeCount": len(original_skills),
        "afterCount": len(parsed["skills"]),
        "applied": True
    }

    return extraction_result, parsed


# ---------------------------------------
# AI PROCESSING SUMMARY
# ---------------------------------------

def build_ai_summary(
    candidate_metadata: list,
    use_ai: bool
):

    metadata_list = [
        candidate.get("aiMetadata", {})
        for candidate in candidate_metadata
    ]

    ai_processed = sum(
        1
        for metadata in metadata_list
        if metadata.get("aiUsed") is True
    )

    fallback_count = sum(
        1
        for metadata in metadata_list
        if metadata.get("aiFallback") is True
    )

    rule_based_count = sum(
        1
        for metadata in metadata_list
        if metadata.get("extractionMethod")
        == "rule_based"
    )

    added_skills_count = sum(
        len(metadata.get("addedSkills", []))
        for metadata in metadata_list
    )

    rejected_skills_count = sum(
        len(metadata.get("rejectedSkills", []))
        for metadata in metadata_list
    )

    total_ai_duration = round(
        sum(
            metadata.get("durationSeconds", 0)
            for metadata in metadata_list
        ),
        2
    )

    models = sorted({
        metadata["model"]
        for metadata in metadata_list
        if metadata.get("model")
    })

    if not use_ai:

        processing_mode = "rule_based"

    elif ai_processed == len(metadata_list):

        processing_mode = "hybrid"

    elif ai_processed > 0:

        processing_mode = "mixed"

    else:

        processing_mode = "fallback"

    return {
        "aiRequested": use_ai,
        "processingMode": processing_mode,
        "totalResumes": len(metadata_list),
        "aiProcessedResumes": ai_processed,
        "ruleBasedResumes": rule_based_count,
        "fallbackResumes": fallback_count,
        "additionalSkillsDiscovered":
            added_skills_count,
        "rejectedAISkills":
            rejected_skills_count,
        "totalAIDurationSeconds":
            total_ai_duration,
        "models": models,
        "skillNormalizationApplied": True
    }


# ---------------------------------------
# BASIC API ENDPOINT
# ---------------------------------------

@app.get("/")
def home():

    return {
        "message":
            "Intelligent Resume Ranking System API",

        "status": "running",

        "timestamp": datetime.now(
            timezone.utc
        ).isoformat()
    }


# ---------------------------------------
# LIVE SYSTEM HEALTH MONITORING
# ---------------------------------------

@app.get("/health")
def health():

    database_connected = False

    try:

        with get_connection() as connection:

            with connection.cursor() as cursor:

                cursor.execute("SELECT 1")

                database_connected = (
                    cursor.fetchone()[0] == 1
                )

    except psycopg.Error:

        logger.warning(
            "Database health check failed."
        )

    engine_exists = ENGINE_PATH.is_file()

    ai_status = check_ai_status()

    ai_integrated = True

    overall_status = (
        "healthy"
        if database_connected and engine_exists
        else "degraded"
    )

    return {
        "status": overall_status,
        "backendConnected": True,
        "databaseConnected": database_connected,
        "engineExists": engine_exists,
        "aiIntegrated": ai_integrated,
        "aiReady": ai_status["ready"],
        "aiServerConnected": ai_status["serverConnected"],
        "aiModelAvailable": ai_status["modelAvailable"],
        "aiModel": ai_status["model"],
        "aiError": ai_status["error"],

        "timestamp": datetime.now(
            timezone.utc
        ).isoformat()
    }


# ---------------------------------------
# DASHBOARD STATISTICS
# ---------------------------------------

@app.get("/dashboard-stats")
def dashboard_stats():

    try:

        return get_dashboard_stats()

    except psycopg.Error:

        logger.exception(
            "Failed to retrieve dashboard statistics."
        )

        raise HTTPException(
            status_code=503,
            detail="Dashboard statistics are unavailable."
        )


# ---------------------------------------
# CANDIDATES DIRECTORY
# ---------------------------------------

@app.get("/candidates", tags=["Candidates"])
def candidates_directory(

    limit: Annotated[
        int, Query(ge=1, le=100)
    ] = 50,

    offset: Annotated[
        int, Query(ge=0)
    ] = 0,

    search: Annotated[
        str, Query(max_length=200)
    ] = "",

    education: Annotated[
        str, Query(max_length=200)
    ] = "",

    min_experience: Annotated[
        float | None,
        Query(ge=0, le=999.99)
    ] = None,

    max_experience: Annotated[
        float | None,
        Query(ge=0, le=999.99)
    ] = None
):

    if (
        min_experience is not None
        and max_experience is not None
        and min_experience > max_experience
    ):

        raise HTTPException(
            status_code=422,
            detail=(
                "Minimum experience cannot be greater "
                "than maximum experience."
            )
        )

    try:

        return get_candidates(
            limit=limit,
            offset=offset,
            search=search,
            education=education,
            min_experience=min_experience,
            max_experience=max_experience
        )

    except psycopg.Error:

        logger.exception(
            "Failed to retrieve candidate records."
        )

        raise HTTPException(
            status_code=503,
            detail="Candidate records are unavailable."
        )


# ---------------------------------------
# CANDIDATE DIRECTORY STATISTICS
# ---------------------------------------

@app.get(
    "/candidates/stats",
    tags=["Candidates"]
)
def candidate_statistics():

    try:

        return get_candidate_statistics()

    except psycopg.Error:

        logger.exception(
            "Failed to retrieve candidate statistics."
        )

        raise HTTPException(
            status_code=503,
            detail="Candidate statistics are unavailable."
        )


# ---------------------------------------
# INDIVIDUAL CANDIDATE PROFILE
# ---------------------------------------

@app.get(
    "/candidates/{candidate_id}",
    tags=["Candidates"]
)
def candidate_profile(candidate_id: int):

    if candidate_id < 1:

        raise HTTPException(
            status_code=422,
            detail="Candidate ID must be positive."
        )

    try:

        candidate = get_candidate_details(
            candidate_id
        )

    except psycopg.Error:

        logger.exception(
            "Failed to retrieve candidate profile %s.",
            candidate_id
        )

        raise HTTPException(
            status_code=503,
            detail="Candidate profile is unavailable."
        )

    if candidate is None:

        raise HTTPException(
            status_code=404,
            detail="Candidate not found."
        )

    return candidate


# ---------------------------------------
# C++ RANKING ENGINE
# ---------------------------------------

@app.get(
    "/candidates/{candidate_id}/photo",
    tags=["Candidates"],
    response_class=Response,
    responses={
        200: {
            "content": {
                "image/jpeg": {}
            },
            "description": "Candidate photograph"
        },
        404: {
            "description": "Photograph not found"
        }
    }
)
def candidate_photo(candidate_id: int):

    if candidate_id < 1:

        raise HTTPException(
            status_code=422,
            detail="Candidate ID must be positive."
        )

    try:

        photo = get_candidate_photo(
            candidate_id
        )

    except psycopg.Error:

        logger.exception(
            "Failed to retrieve candidate photograph."
        )

        raise HTTPException(
            status_code=503,
            detail="Candidate photograph is unavailable."
        )

    if photo is None:

        raise HTTPException(
            status_code=404,
            detail="Candidate photograph not found."
        )

    return Response(
        content=photo["photoBytes"],
        media_type=photo["photoMimeType"],
        headers={
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff"
        }
    )


# ---------------------------------------
# C++ RANKING ENGINE
# ---------------------------------------

def execute_ranking_engine(
    request: RankingRequest
):

    if not ENGINE_PATH.is_file():

        raise HTTPException(
            status_code=500,
            detail=(
                "C++ ranking engine not found. "
                "Compile dsa-engine/main.cpp first."
            )
        )

    try:

        result = subprocess.run(
            [str(ENGINE_PATH)],
            input=request.model_dump_json(),
            text=True,
            encoding="utf-8",
            capture_output=True,
            timeout=15,
            check=False
        )

    except subprocess.TimeoutExpired:

        raise HTTPException(
            status_code=504,
            detail=(
                "The ranking engine exceeded "
                "the time limit."
            )
        )

    except OSError as error:

        raise HTTPException(
            status_code=500,
            detail=(
                f"Unable to start ranking engine: {error}"
            )
        )

    if result.returncode != 0:

        raise HTTPException(
            status_code=500,
            detail=(
                "Ranking engine failed: "
                + (
                    result.stderr.strip()
                    or "Unknown error"
                )
            )
        )

    try:

        return json.loads(result.stdout)

    except json.JSONDecodeError:

        raise HTTPException(
            status_code=500,
            detail=(
                "Ranking engine returned invalid JSON."
            )
        )


# ---------------------------------------
# RANK STRUCTURED CANDIDATES
# ---------------------------------------

@app.post("/rank-candidates")
def rank_candidates(
    request: RankingRequest
):

    return execute_ranking_engine(
        request
    )


# ---------------------------------------
# UPLOAD AND PARSE ONE RESUME
# ---------------------------------------

@app.post("/upload-resume")
async def upload_resume(

    file: Annotated[
        UploadFile, File()
    ],

    useAI: Annotated[
        bool, Form()
    ] = False
):

    try:

        filename = file.filename or ""

        extension = Path(
            filename
        ).suffix.lower()

        if extension not in [
            ".pdf",
            ".docx"
        ]:

            raise HTTPException(
                status_code=400,
                detail=(
                    "Only PDF and DOCX resumes "
                    "are supported."
                )
            )

        file_content = await file.read(
            MAX_FILE_SIZE + 1
        )

        if len(file_content) > MAX_FILE_SIZE:

            raise HTTPException(
                status_code=413,
                detail=(
                    "Resume exceeds the maximum "
                    "size of 10 MB."
                )
            )

        try:

            (
                extraction_result,
                candidate_data
            ) = await run_in_threadpool(
                process_resume_document,
                filename,
                file_content,
                useAI
            )

            photo_result = await run_in_threadpool(
                extract_resume_photo,
                filename,
                file_content
            )

            return {
                "message":
                    "Resume parsed successfully.",

                "data": {
                    **extraction_result,
                    "candidate": candidate_data,

                    "photoMetadata": {
                        "photoFound":
                            photo_result["photoFound"],
                        "photoMimeType":
                            photo_result["photoMimeType"],
                        "photoWidth":
                            photo_result["photoWidth"],
                        "photoHeight":
                            photo_result["photoHeight"],
                        "photoSource":
                            photo_result["photoSource"],
                        "reason":
                            photo_result["reason"]
                    }
                }
            }

        except ValueError as error:

            raise HTTPException(
                status_code=400,
                detail=str(error)
            )

    finally:

        await file.close()


# ---------------------------------------
# UPLOAD AND RANK MULTIPLE RESUMES
# ---------------------------------------

@app.get(
    "/ranking-progress/{request_id}",
    tags=["Ranking Progress"]
)
async def ranking_progress(request_id: str):

    try:

        progress = get_progress(request_id)

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    if progress is None:

        raise HTTPException(
            status_code=404,
            detail="Ranking progress not found."
        )

    return progress


@app.post("/rank-uploaded-resumes")
async def rank_uploaded_resumes(

    job: Annotated[
        str, Form()
    ],

    files: Annotated[
        list[UploadFile], File()
    ],

    topK: Annotated[
        int, Form(ge=0)
    ] = 3,

    useAI: Annotated[
        bool, Form()
    ] = False,

    requestId: Annotated[
        str | None, Form()
    ] = None
):

    progress_id = None

    try:

        if not files:

            raise HTTPException(
                status_code=400,
                detail="Upload at least one resume."
            )

        if len(files) > MAX_RESUMES:

            raise HTTPException(
                status_code=400,
                detail=(
                    f"Maximum {MAX_RESUMES} "
                    "resumes per request."
                )
            )

        if requestId is not None:

            try:

                normalized_id = validate_request_id(
                    requestId
                )

                create_progress(
                    normalized_id,
                    len(files)
                )

                progress_id = normalized_id

            except ValueError as error:

                raise HTTPException(
                    status_code=400,
                    detail=str(error)
                )

        # -----------------------------------
        # VALIDATE JOB REQUIREMENTS
        # -----------------------------------

        try:

            job_data = JobData.model_validate_json(
                job
            )

            # Validate applicable scoring categories
            # before performing expensive extraction.

            RankingRequest(
                job=job_data,
                candidates=[],
                topK=topK
            )

        except ValidationError as error:

            raise HTTPException(
                status_code=422,
                detail=error.errors(
                    include_context=False,
                    include_input=False
                )
            )

        except ValueError:

            raise HTTPException(
                status_code=400,
                detail="Job must contain valid JSON."
            )

        candidates = []

        candidate_metadata = []

        candidate_photos = {}

        saved_photo_metadata = {}

        experience_is_required = (
            job_data.requiredExperience > 0
            and job_data.weights.experience > 0
        )

        # -----------------------------------
        # PROCESS RESUMES SEQUENTIALLY
        # -----------------------------------

        for index, file in enumerate(
            files,
            start=1
        ):

            if progress_id is not None:

                update_progress(
                    progress_id,
                    stage="extracting",
                    current_resume=index,
                    message=(
                        f"Reading resume {index} "
                        f"of {len(files)}..."
                    )
                )

            filename = file.filename or ""

            extension = Path(
                filename
            ).suffix.lower()

            if extension not in [
                ".pdf",
                ".docx"
            ]:

                raise HTTPException(
                    status_code=400,
                    detail=(
                        f"Unsupported file: {filename}. "
                        "Only PDF and DOCX are allowed."
                    )
                )

            file_content = await file.read(
                MAX_FILE_SIZE + 1
            )

            if len(file_content) > MAX_FILE_SIZE:

                raise HTTPException(
                    status_code=413,
                    detail=(
                        f"File exceeds 10 MB: {filename}"
                    )
                )

            if progress_id is not None:

                update_progress(
                    progress_id,
                    stage="analyzing",
                    current_resume=index,
                    message=(
                        f"AI-assisted analysis of resume "
                        f"{index} of {len(files)}..."
                        if useAI
                        else
                        f"Analyzing resume {index} "
                        f"of {len(files)}..."
                    )
                )

            try:

                (
                    extraction_result,
                    parsed
                ) = await run_in_threadpool(
                    process_resume_document,
                    filename,
                    file_content,
                    useAI
                )

            except ValueError as error:

                raise HTTPException(
                    status_code=400,
                    detail=f"{filename}: {error}"
                )

            # -----------------------------------
            # EXPERIENCE VERIFICATION
            # -----------------------------------

            experience_unknown = (
                parsed["experience"] is None
            )

            provisional_experience = (
                0.0
                if experience_unknown
                else parsed["experience"]
            )

            requires_verification = (
                experience_unknown
            )

            candidate_name = (
                parsed["name"]
                or f"Unknown Candidate {index}"
            )

            candidate = CandidateData(

                id=index,

                name=candidate_name,

                email=parsed.get("email"),
                phone=parsed.get("phone"),

                skills=parsed["skills"],

                experience=provisional_experience,

                education=parsed["education"],

                educationDetails=parsed.get(
                    "educationDetails", {}
                ),

                projects=parsed["projects"],

                certifications=parsed[
                    "certifications"
                ],

                additionalQualifications=parsed[
                    "additionalQualifications"
                ]
            )

            candidates.append(candidate)

            # Extract photograph independently of scoring.

            candidate_photos[index] = (
                await run_in_threadpool(
                    extract_resume_photo,
                    filename,
                    file_content
                )
            )

            # -----------------------------------
            # CANDIDATE PROCESSING METADATA
            # -----------------------------------

            candidate_metadata.append({

                "id": index,

                "filename": filename,

                "name": candidate_name,

                "experienceUnknown":
                    experience_unknown,

                "originalExperience":
                    parsed["experience"],

                "experienceUsedForScoring":
                    provisional_experience,

                "experienceSource":
                    parsed["experienceDetails"][
                        "source"
                    ],

                "requiresExperienceVerification":
                    requires_verification,

                "warnings":
                    parsed["warnings"],

                "aiMetadata":
                    parsed["aiMetadata"]
            })

            if progress_id is not None:

                update_progress(
                    progress_id,
                    stage="analyzing",
                    completed_resumes=index,
                    current_resume=index,
                    message=(
                        f"{index} of {len(files)} "
                        "resumes processed."
                    )
                )

        # -----------------------------------
        # RANKING VERIFICATION STATUS
        # -----------------------------------

        ranking_provisional = (
            experience_is_required
            and any(
                item[
                    "requiresExperienceVerification"
                ]
                for item in candidate_metadata
            )
        )

        # -----------------------------------
        # PREPARE C++ RANKING REQUEST
        # -----------------------------------

        try:

            ranking_request = RankingRequest(
                job=job_data,
                candidates=candidates,
                topK=topK
            )

        except ValidationError as error:

            raise HTTPException(
                status_code=422,
                detail=error.errors(
                    include_context=False,
                    include_input=False
                )
            )

        # -----------------------------------
        # EXECUTE C++ RANKING ENGINE
        # -----------------------------------

        if progress_id is not None:

            update_progress(
                progress_id,
                stage="ranking",
                message=(
                    "Generating candidate rankings "
                    "using the C++ DSA engine..."
                )
            )

        ranking_result = await run_in_threadpool(
            execute_ranking_engine,
            ranking_request
        )

        # -----------------------------------
        # CONNECT RANKING AND RESUME METADATA
        # -----------------------------------

        metadata_by_id = {
            item["id"]: item
            for item in candidate_metadata
        }

        for ranking_key in [
            "fullRanking",
            "topCandidates"
        ]:

            for ranked_candidate in (
                ranking_result.get(
                    ranking_key,
                    []
                )
            ):

                candidate_id = ranked_candidate[
                    "id"
                ]

                ranked_candidate[
                    "resumeMetadata"
                ] = metadata_by_id[
                    candidate_id
                ]

        # -----------------------------------
        # BUILD AI PROCESSING SUMMARY
        # -----------------------------------

        ai_summary = build_ai_summary(
            candidate_metadata,
            useAI
        )

        # -----------------------------------
        # SAVE RESULTS TO POSTGRESQL
        # -----------------------------------

        if progress_id is not None:

            update_progress(
                progress_id,
                stage="saving",
                message=(
                    "Saving ranking results "
                    "to the database..."
                )
            )

        try:

            session_id = await run_in_threadpool(

                save_ranking_session,

                job=job_data,

                candidates=candidates,

                candidate_metadata=
                    candidate_metadata,

                ranking_result=ranking_result,

                ranking_provisional=
                    ranking_provisional,

                top_k=ranking_request.topK,
                ai_summary=ai_summary,
                candidate_photos=candidate_photos,
                saved_photo_metadata=saved_photo_metadata
            )

        except (
            psycopg.Error,
            KeyError,
            TypeError,
            ValueError
        ):

            logger.exception(
                "Failed to save ranking session."
            )

            raise HTTPException(
                status_code=503,
                detail=(
                    "Ranking completed, but results "
                    "could not be saved. "
                    "Check backend logs."
                )
            )

        # -----------------------------------
        # CONNECT STORED PHOTOGRAPH METADATA
        # -----------------------------------

        for metadata in candidate_metadata:

            metadata.update(
                saved_photo_metadata.get(
                    metadata["id"],
                    {
                        "hasPhoto": False,
                        "photoUrl": None
                    }
                )
            )

        for ranking_key in [
            "fullRanking",
            "topCandidates"
        ]:

            for ranked_candidate in ranking_result.get(
                ranking_key, []
            ):

                photo_metadata = saved_photo_metadata.get(
                    ranked_candidate["id"],
                    {
                        "hasPhoto": False,
                        "photoUrl": None
                    }
                )

                ranked_candidate.update(
                    photo_metadata
                )

                ranked_candidate["resumeMetadata"].update(
                    photo_metadata
                )

        # -----------------------------------
        # RETURN FINAL RANKING RESPONSE
        # -----------------------------------

        if progress_id is not None:

            complete_progress(progress_id)

        return {

            "message": (
                "Uploaded resumes ranked "
                "and saved successfully."
            ),

            "sessionId": session_id,

            "jobTitle": job_data.title,

            "uploadedResumes": len(files),

            "rankingProvisional":
                ranking_provisional,

            "topK": ranking_request.topK,

            "aiSummary": ai_summary,

            "ranking": ranking_result,

            "candidateMetadata":
                candidate_metadata
        }

    finally:

        if progress_id is not None:

            # Completed records remain unchanged.
            # Unfinished records are marked as failed.

            fail_progress(progress_id)

        for file in files:

            await file.close()


# ---------------------------------------
# RANKING HISTORY
# ---------------------------------------

@app.get("/ranking-history")
def ranking_history(

    limit: Annotated[
        int, Query(ge=1, le=100)
    ] = 50,

    offset: Annotated[
        int, Query(ge=0)
    ] = 0
):

    try:

        return get_ranking_history(
            limit=limit,
            offset=offset
        )

    except psycopg.Error:

        logger.exception(
            "Failed to retrieve ranking history."
        )

        raise HTTPException(
            status_code=503,
            detail="Ranking history is unavailable."
        )


# ---------------------------------------
# RANKING SESSION DETAILS
# ---------------------------------------

@app.get("/ranking-history/{session_id}")
def ranking_history_detail(
    session_id: int
):

    if session_id < 1:

        raise HTTPException(
            status_code=422,
            detail="Session ID must be positive."
        )

    try:

        session = get_ranking_session(
            session_id
        )

    except psycopg.Error:

        logger.exception(
            "Failed to retrieve ranking session."
        )

        raise HTTPException(
            status_code=503,
            detail="Ranking history is unavailable."
        )

    if session is None:

        raise HTTPException(
            status_code=404,
            detail="Ranking session not found."
        )

    return session


# ---------------------------------------
# DELETE RANKING SESSION
# ---------------------------------------

@app.delete("/ranking-history/{session_id}")
def remove_ranking_session(
    session_id: int
):

    if session_id < 1:

        raise HTTPException(
            status_code=422,
            detail="Session ID must be positive."
        )

    try:

        deletion_result = delete_ranking_session(
            session_id
        )

    except psycopg.Error:

        logger.exception(
            "Database error while deleting "
            "ranking session %s.",
            session_id
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Unable to delete the ranking session. "
                "The database operation failed."
            )
        )

    except Exception:

        logger.exception(
            "Unexpected error while deleting "
            "ranking session %s.",
            session_id
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "An unexpected error occurred "
                "while deleting the ranking session."
            )
        )

    if deletion_result is None:

        raise HTTPException(
            status_code=404,
            detail="Ranking session not found."
        )

    return deletion_result


# ---------------------------------------
# SWAGGER FILE UPLOAD COMPATIBILITY
# ---------------------------------------

def custom_openapi():

    if app.openapi_schema:

        return app.openapi_schema

    schema = get_openapi(

        title=app.title,

        version=app.version,

        description=app.description,

        routes=app.routes
    )

    for name, definition in schema.get(
        "components",
        {}
    ).get(
        "schemas",
        {}
    ).items():

        if not name.startswith("Body_"):

            continue

        for property_schema in definition.get(
            "properties",
            {}
        ).values():

            # Single uploaded file

            if (
                property_schema.get("type")
                == "string"

                and property_schema.get(
                    "contentMediaType"
                )
                == "application/octet-stream"
            ):

                property_schema.pop(
                    "contentMediaType",
                    None
                )

                property_schema[
                    "format"
                ] = "binary"

            # Multiple uploaded files

            if (
                property_schema.get("type")
                == "array"
            ):

                items = property_schema.get(
                    "items",
                    {}
                )

                if (
                    items.get("type")
                    == "string"

                    and items.get(
                        "contentMediaType"
                    )
                    == "application/octet-stream"
                ):

                    items.pop(
                        "contentMediaType",
                        None
                    )

                    items["format"] = "binary"

    app.openapi_schema = schema

    return schema


# Register job description upload endpoints.
app.include_router(
    create_job_description_router(
        AI_PROCESSING_LOCK
    )
)

app.include_router(report_router)

app.openapi = custom_openapi

from backend.auth_routes import router as auth_router
from backend.session_service import validate_auth_session
from backend.database import recruiter_context
from fastapi import Request
from fastapi.responses import JSONResponse
app.include_router(auth_router)
from backend.shortlist_email_routes import router as shortlist_email_router
app.include_router(shortlist_email_router)
@app.middleware('http')
async def account_scope(request: Request, call_next):
    path=request.url.path
    if request.method=='OPTIONS' or path in ('/','/health','/docs','/openapi.json','/redoc','/auth/register','/auth/login','/auth/verify','/auth/resend','/auth/forgot','/auth/reset'):
        return await call_next(request)
    token=request.cookies.get('resume_session','')
    try: recruiter=await run_in_threadpool(validate_auth_session,token)
    except psycopg.Error: return JSONResponse({'detail':'Authentication database unavailable'},503)
    if not recruiter: return JSONResponse({'detail':'Sign in required'},401)
    request.state.recruiter=recruiter
    if path.startswith('/auth/'): return await call_next(request)
    ctx=recruiter_context.set(recruiter['id'])
    try: return await call_next(request)
    finally: recruiter_context.reset(ctx)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
