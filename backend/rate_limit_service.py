
import hashlib
import hmac
import math

from dataclasses import dataclass
from datetime import timedelta

import psycopg

from fastapi import HTTPException, status

from backend.database import get_connection
from backend.security import OTP_SECRET_KEY


# ============================================
# RATE LIMIT POLICIES
# ============================================

@dataclass(frozen=True)
class RateLimitPolicy:

    max_attempts: int
    window_minutes: int
    block_minutes: int


RATE_LIMIT_POLICIES = {

    "login": RateLimitPolicy(5, 15, 15),

    "register": RateLimitPolicy(5, 60, 60),

    "verify_email": RateLimitPolicy(5, 10, 10),

    "resend_otp": RateLimitPolicy(5, 60, 60),

    "forgot_password": RateLimitPolicy(5, 60, 60),

    "reset_password": RateLimitPolicy(5, 10, 15),

    "google_login": RateLimitPolicy(10, 15, 15)
}


# ============================================
# HASH RATE LIMIT IDENTIFIER
# ============================================

def hash_identifier(
    action: str,
    identifier: str
) -> str:

    normalized_identifier = (
        identifier.strip().lower()
    )

    if not normalized_identifier:
        raise ValueError(
            "Rate limit identifier is required."
        )

    message = (
        f"rate-limit:{action}:"
        f"{normalized_identifier}"
    )

    return hmac.new(
        OTP_SECRET_KEY.encode("utf-8"),
        message.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()


# ============================================
# RATE LIMIT ERROR
# ============================================

def rate_limit_error(
    retry_after: int
) -> HTTPException:

    retry_after = max(1, retry_after)

    return HTTPException(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        detail=(
            "Too many attempts. "
            "Please wait before trying again."
        ),
        headers={
            "Retry-After": str(retry_after)
        }
    )


# ============================================
# CHECK AND RECORD ATTEMPT
# ============================================

def enforce_rate_limit(
    action: str,
    identifier: str
) -> None:

    if action not in RATE_LIMIT_POLICIES:
        raise ValueError(
            f"Unknown rate limit action: {action}"
        )

    policy = RATE_LIMIT_POLICIES[action]

    identifier_hash = hash_identifier(
        action,
        identifier
    )

    retry_after = None

    try:

        with get_connection() as conn:
            with conn.cursor() as cursor:

                # Create the record if it does not exist.

                cursor.execute(
                    """
                    INSERT INTO auth_rate_limits (
                        action,
                        identifier_hash,
                        attempt_count
                    )
                    VALUES (%s, %s, 0)
                    ON CONFLICT (
                        action,
                        identifier_hash
                    )
                    DO NOTHING
                    """,
                    (
                        action,
                        identifier_hash
                    )
                )

                # Lock the record to prevent concurrent
                # requests bypassing the attempt limit.

                cursor.execute(
                    """
                    SELECT
                        attempt_count,
                        window_started_at,
                        blocked_until
                    FROM auth_rate_limits
                    WHERE action = %s
                        AND identifier_hash = %s
                    FOR UPDATE
                    """,
                    (
                        action,
                        identifier_hash
                    )
                )

                row = cursor.fetchone()

                attempt_count = row[0]
                window_started_at = row[1]
                blocked_until = row[2]

                cursor.execute(
                    "SELECT clock_timestamp()"
                )

                now = cursor.fetchone()[0]

                # Check whether an active block exists.

                if (
                    blocked_until is not None
                    and blocked_until > now
                ):

                    retry_after = math.ceil(
                        (
                            blocked_until - now
                        ).total_seconds()
                    )

                else:

                    # Reset expired attempt windows
                    # or completed blocking periods.

                    window_expired = (
                        now >= window_started_at
                        + timedelta(
                            minutes=policy.window_minutes
                        )
                    )

                    if (
                        window_expired
                        or blocked_until is not None
                    ):

                        attempt_count = 0
                        window_started_at = now
                        blocked_until = None

                    # Block attempts exceeding the limit.

                    if (
                        attempt_count
                        >= policy.max_attempts
                    ):

                        blocked_until = (
                            now + timedelta(
                                minutes=policy.block_minutes
                            )
                        )

                        retry_after = (
                            policy.block_minutes * 60
                        )

                    else:

                        attempt_count += 1

                    cursor.execute(
                        """
                        UPDATE auth_rate_limits
                        SET
                            attempt_count = %s,
                            window_started_at = %s,
                            blocked_until = %s,
                            updated_at = %s
                        WHERE action = %s
                            AND identifier_hash = %s
                        """,
                        (
                            attempt_count,
                            window_started_at,
                            blocked_until,
                            now,
                            action,
                            identifier_hash
                        )
                    )

            conn.commit()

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

    # Raise the error only after committing the block.

    if retry_after is not None:

        raise rate_limit_error(retry_after)


# ============================================
# RESET RATE LIMIT
# ============================================

def reset_rate_limit(
    action: str,
    identifier: str
) -> bool:

    identifier_hash = hash_identifier(
        action,
        identifier
    )

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                DELETE FROM auth_rate_limits
                WHERE action = %s
                    AND identifier_hash = %s
                """,
                (
                    action,
                    identifier_hash
                )
            )

            deleted = cursor.rowcount > 0

        conn.commit()

    return deleted


# ============================================
# CLEAN UP OLD RATE LIMIT RECORDS
# ============================================

def cleanup_rate_limits() -> int:

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                DELETE FROM auth_rate_limits
                WHERE updated_at <
                    NOW() - INTERVAL '7 days'
                AND (
                    blocked_until IS NULL
                    OR blocked_until <= NOW()
                )
                """
            )

            deleted_count = cursor.rowcount

        conn.commit()

    return deleted_count
