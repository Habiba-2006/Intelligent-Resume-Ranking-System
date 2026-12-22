
import logging

from pathlib import Path
from typing import Annotated

from fastapi import (
    APIRouter,
    HTTPException,
    UploadFile,
    File,
    Form
)

from pydantic import ValidationError

from starlette.concurrency import run_in_threadpool

from backend.resume_extractor import (
    extract_resume_text,
    MAX_FILE_SIZE
)

from backend.hybrid_job_parser import (
    parse_job_description_hybrid
)


logger = logging.getLogger(__name__)


# ==========================================
# JOB DESCRIPTION DOCUMENT PROCESSING
# ==========================================

def process_job_document(
    filename: str,
    file_content: bytes,
    use_ai: bool,
    ai_processing_lock
):

    # Reuse the existing document extractor.

    try:

        extraction_result = extract_resume_text(
            filename,
            file_content
        )

    except ValueError as error:

        message = str(error).replace(
            "the resume",
            "the job description"
        )

        raise ValueError(message) from error

    job_text = extraction_result["extractedText"]

    # Share the existing AI processing lock
    # with the resume extraction system.

    if use_ai:

        with ai_processing_lock:

            parsed = parse_job_description_hybrid(
                job_text,
                use_ai=True
            )

    else:

        parsed = parse_job_description_hybrid(
            job_text,
            use_ai=False
        )

    return extraction_result, parsed


# ==========================================
# JOB DESCRIPTION API ROUTER
# ==========================================

def create_job_description_router(
    ai_processing_lock
):

    router = APIRouter(
        tags=["Job Description"]
    )

    @router.post("/upload-job-description")
    async def upload_job_description(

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

            # ----------------------------------
            # VALIDATE FILE FORMAT
            # ----------------------------------

            if extension not in [
                ".pdf",
                ".docx"
            ]:

                raise HTTPException(
                    status_code=400,
                    detail=(
                        "Only PDF and DOCX job "
                        "descriptions are supported."
                    )
                )

            # ----------------------------------
            # READ AND VALIDATE FILE SIZE
            # ----------------------------------

            file_content = await file.read(
                MAX_FILE_SIZE + 1
            )

            if len(file_content) > MAX_FILE_SIZE:

                raise HTTPException(
                    status_code=413,
                    detail=(
                        "Job description exceeds "
                        "the maximum size of 10 MB."
                    )
                )

            if not file_content:

                raise HTTPException(
                    status_code=400,
                    detail=(
                        "The uploaded job description "
                        "is empty."
                    )
                )

            # ----------------------------------
            # EXTRACT AND ANALYZE DOCUMENT
            # ----------------------------------

            try:

                (
                    extraction_result,
                    parsed
                ) = await run_in_threadpool(

                    process_job_document,

                    filename,

                    file_content,

                    useAI,

                    ai_processing_lock
                )

            except ValidationError:

                logger.warning(
                    "Extracted job description "
                    "failed schema validation."
                )

                raise HTTPException(
                    status_code=422,
                    detail=(
                        "Some extracted job requirements "
                        "could not be validated. "
                        "Please enter the requirements "
                        "manually."
                    )
                )

            except ValueError as error:

                raise HTTPException(
                    status_code=400,
                    detail=str(error)
                )

            # ----------------------------------
            # RETURN EDITABLE JOB REQUIREMENTS
            # ----------------------------------

            return {

                "message": (
                    "Job description parsed successfully."
                ),

                "data": {

                    **extraction_result,

                    **parsed
                }
            }

        finally:

            await file.close()

    return router
