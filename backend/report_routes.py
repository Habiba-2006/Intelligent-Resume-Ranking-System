
import logging
import re

from fastapi import APIRouter, HTTPException, Path, Query
from fastapi.responses import Response

from backend.ranking_repository import get_ranking_session
from backend.report_service import generate_pdf_report
from backend.csv_report_service import generate_csv_report


# ==========================================================
# ROUTER CONFIGURATION
# ==========================================================

router = APIRouter(
    prefix="/ranking-history",
    tags=["Report Exports"],
)

logger = logging.getLogger(__name__)


# ==========================================================
# DOWNLOAD FILENAME
# ==========================================================

def build_report_filename(
    job_title: str,
    session_id: int,
    extension: str,
    include_photos: bool = False,
) -> str:

    safe_title = re.sub(
        r"[^a-zA-Z0-9_-]+",
        "_",
        str(job_title or "ranking"),
    )

    safe_title = safe_title.strip("_-")[:70]

    if not safe_title:
        safe_title = "ranking"

    photo_suffix = (
        "_with_photos"
        if include_photos else ""
    )

    return (
        f"ResumeRank_{safe_title}"
        f"_Session_{session_id}"
        f"{photo_suffix}.{extension}"
    )


# ==========================================================
# LOAD SAVED RANKING SESSION
# ==========================================================

def load_report_session(session_id: int):

    try:

        session = get_ranking_session(session_id)

    except Exception:

        logger.exception(
            "Unable to load ranking session %s",
            session_id,
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Ranking information is temporarily "
                "unavailable. Please try again."
            ),
        )

    if session is None:

        raise HTTPException(
            status_code=404,
            detail="Ranking session not found.",
        )

    return session


# ==========================================================
# PDF REPORT DOWNLOAD
# ==========================================================

@router.get(
    "/{session_id}/export/pdf",
    response_class=Response,
    summary="Download candidate evaluation PDF report",
    responses={
        200: {
            "description": "PDF ranking report",
            "content": {
                "application/pdf": {}
            },
        },
        404: {
            "description": "Ranking session not found"
        },
        422: {
            "description": "Invalid request parameters"
        },
        500: {
            "description": "Report generation failed"
        },
        503: {
            "description": "Ranking data unavailable"
        },
    },
)
def export_ranking_pdf(
    session_id: int = Path(
        ...,
        ge=1,
        description="Saved ranking session ID",
    ),
    include_photos: bool = Query(
        False,
        description=(
            "Include available unverified "
            "candidate photographs"
        ),
    ),
):

    session = load_report_session(session_id)

    try:

        pdf_bytes = generate_pdf_report(
            session,
            include_photos=include_photos,
        )

        if not pdf_bytes.startswith(b"%PDF-"):

            raise ValueError(
                "Invalid PDF report generated."
            )

        filename = build_report_filename(
            job_title=session.get("jobTitle"),
            session_id=session_id,
            extension="pdf",
            include_photos=include_photos,
        )

    except Exception:

        logger.exception(
            "PDF report generation failed for session %s",
            session_id,
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to generate the PDF report. "
                "Please try again."
            ),
        )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": (
                f'attachment; filename="{filename}"'
            ),
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Access-Control-Expose-Headers": (
                "Content-Disposition"
            ),
        },
    )


# ==========================================================
# CSV REPORT DOWNLOAD
# ==========================================================

@router.get(
    "/{session_id}/export/csv",
    response_class=Response,
    summary="Download candidate ranking CSV report",
    responses={
        200: {
            "description": "CSV ranking report",
            "content": {
                "text/csv": {}
            },
        },
        404: {
            "description": "Ranking session not found"
        },
        422: {
            "description": "Invalid request parameters"
        },
        500: {
            "description": "Report generation failed"
        },
        503: {
            "description": "Ranking data unavailable"
        },
    },
)
def export_ranking_csv(
    session_id: int = Path(
        ...,
        ge=1,
        description="Saved ranking session ID",
    ),
):

    session = load_report_session(session_id)

    try:

        csv_bytes = generate_csv_report(session)

        if (
            not isinstance(csv_bytes, bytes)
            or not csv_bytes.startswith(b"\xef\xbb\xbf")
            or len(csv_bytes) <= 3
        ):

            raise ValueError(
                "Invalid CSV report generated."
            )

        filename = build_report_filename(
            job_title=session.get("jobTitle"),
            session_id=session_id,
            extension="csv",
        )

    except Exception:

        logger.exception(
            "CSV report generation failed for session %s",
            session_id,
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "Unable to generate the CSV report. "
                "Please try again."
            ),
        )

    return Response(
        content=csv_bytes,
        media_type="text/csv",
        headers={
            "Content-Disposition": (
                f'attachment; filename="{filename}"'
            ),
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Access-Control-Expose-Headers": (
                "Content-Disposition"
            ),
        },
    )
