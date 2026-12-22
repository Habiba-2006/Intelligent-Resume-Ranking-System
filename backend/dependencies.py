
from typing import Annotated

import psycopg

from fastapi import Depends, HTTPException, status

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)

from backend.session_service import (
    validate_auth_session
)


# ============================================
# BEARER TOKEN SECURITY
# ============================================

bearer_scheme = HTTPBearer(
    auto_error=False,
    scheme_name="Recruiter Authentication",
    description="Enter your ResumeRank access token."
)


# ============================================
# AUTHENTICATION ERROR
# ============================================

def authentication_error() -> HTTPException:

    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=(
            "Your session is invalid or has expired. "
            "Please sign in again."
        ),
        headers={
            "WWW-Authenticate": "Bearer"
        }
    )


# ============================================
# GET CURRENT AUTHENTICATED RECRUITER
# ============================================

def get_current_recruiter(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme)
    ]
) -> dict:

    if credentials is None:
        raise authentication_error()

    if credentials.scheme.lower() != "bearer":
        raise authentication_error()

    token = credentials.credentials

    if not token:
        raise authentication_error()

    try:

        recruiter = validate_auth_session(token)

    except psycopg.Error as exc:

        raise HTTPException(
            status_code=(
                status.HTTP_503_SERVICE_UNAVAILABLE
            ),
            detail=(
                "Authentication is temporarily "
                "unavailable. Please try again."
            )
        ) from exc

    if recruiter is None:
        raise authentication_error()

    return recruiter


# ============================================
# REUSABLE AUTHENTICATION DEPENDENCY
# ============================================

CurrentRecruiter = Annotated[
    dict,
    Depends(get_current_recruiter)
]


# ============================================
# GET CURRENT RECRUITER ID
# ============================================

def get_current_recruiter_id(
    recruiter: CurrentRecruiter
) -> int:

    return recruiter["id"]


CurrentRecruiterID = Annotated[
    int,
    Depends(get_current_recruiter_id)
]
