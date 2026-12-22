
from uuid import UUID, uuid4

from backend.database import get_connection

from backend.security import (
    create_access_token,
    verify_access_token,
    get_token_expiration
)


# ============================================
# CREATE AUTHENTICATION SESSION
# ============================================

def create_auth_session(
    recruiter_id: int,
    remember_me: bool = False
) -> dict:

    if recruiter_id <= 0:
        raise ValueError("Invalid recruiter ID.")

    session_id = uuid4()

    expires_at = get_token_expiration(
        remember_me
    )

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                SELECT id
                FROM recruiters
                WHERE id = %s
                    AND is_active = TRUE
                    AND is_verified = TRUE
                FOR UPDATE
                """,
                (recruiter_id,)
            )

            if cursor.fetchone() is None:
                raise ValueError(
                    "Recruiter account is unavailable."
                )

            cursor.execute(
                """
                INSERT INTO auth_sessions (
                    id,
                    recruiter_id,
                    expires_at,
                    remember_me
                )
                VALUES (%s, %s, %s, %s)
                """,
                (
                    session_id,
                    recruiter_id,
                    expires_at,
                    remember_me
                )
            )

            access_token = create_access_token(
                recruiter_id=recruiter_id,
                session_id=session_id,
                expires_at=expires_at
            )

        conn.commit()

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_at": expires_at.isoformat()
    }


# ============================================
# VALIDATE AUTHENTICATION SESSION
# ============================================

def validate_auth_session(
    token: str
) -> dict | None:

    payload = verify_access_token(token)

    if payload is None:
        return None

    recruiter_id = int(payload["sub"])
    session_id = UUID(payload["jti"])

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                SELECT
                    r.id,
                    r.full_name,
                    r.email,
                    r.company,
                    r.designation,
                    r.industry,
                    r.country,
                    r.is_active,
                    r.is_verified,
                    (r.google_id IS NOT NULL),
                    s.id,
                    s.expires_at
                FROM auth_sessions s
                JOIN recruiters r
                    ON s.recruiter_id = r.id
                WHERE s.id = %s
                    AND s.recruiter_id = %s
                    AND s.revoked_at IS NULL
                    AND s.expires_at > NOW()
                    AND r.is_active = TRUE
                    AND r.is_verified = TRUE
                """,
                (
                    session_id,
                    recruiter_id
                )
            )

            row = cursor.fetchone()

    if row is None:
        return None

    return {
        "id": row[0],
        "full_name": row[1],
        "email": row[2],
        "company": row[3],
        "designation": row[4],
        "industry": row[5],
        "country": row[6],
        "is_active": row[7],
        "is_verified": row[8],
        "google_linked": row[9],
        "session_id": str(row[10]),
        "session_expires_at": row[11].isoformat()
    }


# ============================================
# REVOKE INDIVIDUAL SESSION
# ============================================

def revoke_auth_session(
    session_id: UUID | str,
    recruiter_id: int
) -> bool:

    session_uuid = UUID(str(session_id))

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                UPDATE auth_sessions
                SET revoked_at = NOW()
                WHERE id = %s
                    AND recruiter_id = %s
                    AND revoked_at IS NULL
                """,
                (
                    session_uuid,
                    recruiter_id
                )
            )

            revoked = cursor.rowcount > 0

        conn.commit()

    return revoked


# ============================================
# REVOKE ALL RECRUITER SESSIONS
# ============================================

def revoke_all_auth_sessions(
    recruiter_id: int
) -> int:

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                UPDATE auth_sessions
                SET revoked_at = NOW()
                WHERE recruiter_id = %s
                    AND revoked_at IS NULL
                """,
                (recruiter_id,)
            )

            revoked_count = cursor.rowcount

        conn.commit()

    return revoked_count


# ============================================
# CLEAN UP OLD AUTHENTICATION SESSIONS
# ============================================

def cleanup_auth_sessions() -> int:

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                DELETE FROM auth_sessions
                WHERE expires_at <
                    NOW() - INTERVAL '7 days'
                OR revoked_at <
                    NOW() - INTERVAL '7 days'
                """
            )

            deleted_count = cursor.rowcount

        conn.commit()

    return deleted_count
