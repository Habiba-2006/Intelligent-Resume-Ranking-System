"""Optional feature: email the shortlisted (top-K) candidates.

Nothing is sent automatically. The frontend first asks for a preview
(GET) and only sends (POST) when the recruiter presses "Send email".
"""

import logging

from fastapi import APIRouter, HTTPException, Path
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from backend.database import get_connection
from backend.email_service import (
    EmailServiceError,
    email_service_configured,
    send_email,
)
from backend.ranking_repository import get_ranking_session

router = APIRouter(
    prefix="/ranking-history",
    tags=["Shortlist Email"],
)

logger = logging.getLogger(__name__)


def default_message(job_title: str) -> tuple[str, str]:
    subject = f"You have been shortlisted - {job_title}"
    body = (
        "Dear {name},\n\n"
        "Thank you for applying for the position of "
        f"{job_title}. We are pleased to inform you that your "
        "resume has been shortlisted for the next stage of our "
        "selection process.\n\n"
        "Our recruitment team will contact you shortly with "
        "further details.\n\n"
        "Kind regards,\nRecruitment Team"
    )
    return subject, body


def load_shortlist(session_id: int) -> dict:
    try:
        session = get_ranking_session(session_id)
    except Exception:
        logger.exception("Unable to load ranking session %s", session_id)
        raise HTTPException(
            status_code=503,
            detail="Ranking information is temporarily unavailable.",
        )

    if session is None:
        raise HTTPException(
            status_code=404, detail="Ranking session not found."
        )

    top = session["ranking"]["topCandidates"]
    ids = [c["id"] for c in top]
    emails: dict[int, str | None] = {}

    if ids:
        try:
            with get_connection() as connection:
                with connection.cursor() as cursor:
                    cursor.execute(
                        "SELECT id, email FROM candidates "
                        "WHERE id = ANY(%s)",
                        (ids,),
                    )
                    for cid, email in cursor.fetchall():
                        emails[cid] = (email or "").strip() or None
        except Exception:
            logger.exception("Unable to load candidate emails")
            raise HTTPException(
                status_code=503,
                detail="Candidate emails are temporarily unavailable.",
            )

    return {
        "jobTitle": session["jobTitle"],
        "candidates": [
            {
                "id": c["id"],
                "name": c["name"],
                "rank": c["rank"],
                "score": c["score"],
                "email": emails.get(c["id"]),
            }
            for c in top
        ],
    }


@router.get("/{session_id}/shortlist-email/preview")
def preview_shortlist_email(
    session_id: int = Path(..., ge=1),
):
    data = load_shortlist(session_id)
    subject, body = default_message(data["jobTitle"])
    return {
        "jobTitle": data["jobTitle"],
        "emailConfigured": email_service_configured(),
        "subject": subject,
        "body": body,
        "candidates": data["candidates"],
    }


class ShortlistEmailRequest(BaseModel):
    candidateIds: list[int] = Field(min_length=1, max_length=200)
    subject: str = Field(min_length=1, max_length=200)
    body: str = Field(min_length=1, max_length=5000)


@router.post("/{session_id}/shortlist-email/send")
async def send_shortlist_email(
    payload: ShortlistEmailRequest,
    session_id: int = Path(..., ge=1),
):
    if not email_service_configured():
        raise HTTPException(
            status_code=503,
            detail=(
                "Email service is not configured. Set SMTP_EMAIL and "
                "SMTP_PASSWORD in backend/.env."
            ),
        )

    data = await run_in_threadpool(load_shortlist, session_id)
    allowed = {c["id"]: c for c in data["candidates"]}
    results = []

    for cid in dict.fromkeys(payload.candidateIds):
        candidate = allowed.get(cid)

        # Only shortlisted candidates of this session can be emailed.
        if candidate is None:
            results.append(
                {"id": cid, "status": "skipped",
                 "detail": "Not in this shortlist."}
            )
            continue

        if not candidate["email"]:
            results.append(
                {"id": cid, "name": candidate["name"],
                 "status": "skipped",
                 "detail": "No email address found in the resume."}
            )
            continue

        text = payload.body.replace("{name}", candidate["name"])

        try:
            await run_in_threadpool(
                send_email, candidate["email"], payload.subject, text
            )
            results.append(
                {"id": cid, "name": candidate["name"],
                 "status": "sent"}
            )
        except EmailServiceError as exc:
            results.append(
                {"id": cid, "name": candidate["name"],
                 "status": "failed", "detail": str(exc)}
            )

    return {
        "sent": sum(r["status"] == "sent" for r in results),
        "results": results,
    }
