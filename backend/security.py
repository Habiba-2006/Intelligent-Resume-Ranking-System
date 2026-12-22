
import os
import secrets

from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import UUID

import jwt

from dotenv import load_dotenv
from pwdlib import PasswordHash
from jwt.exceptions import InvalidTokenError


# ============================================
# ENVIRONMENT CONFIGURATION
# ============================================

load_dotenv(Path(__file__).resolve().parent / ".env")

JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")
OTP_SECRET_KEY = os.getenv("OTP_SECRET_KEY")

JWT_ALGORITHM = "HS256"

JWT_ISSUER = os.getenv(
    "JWT_ISSUER", "resumerank"
)

JWT_AUDIENCE = os.getenv(
    "JWT_AUDIENCE", "resumerank-api"
)

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

REMEMBER_ME_EXPIRE_MINUTES = int(
    os.getenv("REMEMBER_ME_EXPIRE_MINUTES", "10080")
)


# ============================================
# SECURITY CONFIGURATION VALIDATION
# ============================================

if not JWT_SECRET_KEY or len(JWT_SECRET_KEY) < 64:
    raise RuntimeError(
        "JWT_SECRET_KEY is missing or too short."
    )

if not OTP_SECRET_KEY or len(OTP_SECRET_KEY) < 64:
    raise RuntimeError(
        "OTP_SECRET_KEY is missing or too short."
    )

if secrets.compare_digest(
    JWT_SECRET_KEY, OTP_SECRET_KEY
):
    raise RuntimeError(
        "JWT and OTP secrets must be different."
    )

if ACCESS_TOKEN_EXPIRE_MINUTES <= 0:
    raise RuntimeError(
        "Invalid access token expiration."
    )

if REMEMBER_ME_EXPIRE_MINUTES <= 0:
    raise RuntimeError(
        "Invalid Remember Me expiration."
    )


# ============================================
# PASSWORD HASHING
# ============================================

password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    """
    Hash a password using Argon2id.
    """

    if not isinstance(password, str):
        raise ValueError("Password must be a string.")

    if not 8 <= len(password) <= 128:
        raise ValueError(
            "Password must contain 8 to 128 characters."
        )

    return password_hasher.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str | None
) -> bool:
    """
    Verify a password against its stored hash.
    """

    if not hashed_password:
        return False

    if not isinstance(plain_password, str):
        return False

    if not 1 <= len(plain_password) <= 128:
        return False

    try:
        return password_hasher.verify(
            plain_password,
            hashed_password
        )

    except Exception:
        return False


# ============================================
# TOKEN EXPIRATION
# ============================================

def get_token_expiration(
    remember_me: bool = False
) -> datetime:

    minutes = (
        REMEMBER_ME_EXPIRE_MINUTES
        if remember_me
        else ACCESS_TOKEN_EXPIRE_MINUTES
    )

    return datetime.now(timezone.utc) + timedelta(
        minutes=minutes
    )


# ============================================
# JWT ACCESS TOKEN GENERATION
# ============================================

def create_access_token(
    recruiter_id: int,
    session_id: UUID | str,
    expires_at: datetime
) -> str:

    if recruiter_id <= 0:
        raise ValueError("Invalid recruiter ID.")

    session_uuid = UUID(str(session_id))

    now = datetime.now(timezone.utc)

    if expires_at.tzinfo is None:
        raise ValueError(
            "Expiration must be timezone-aware."
        )

    if expires_at <= now:
        raise ValueError(
            "Token expiration must be in the future."
        )

    payload = {
        "sub": str(recruiter_id),
        "jti": str(session_uuid),
        "iss": JWT_ISSUER,
        "aud": JWT_AUDIENCE,
        "iat": now,
        "nbf": now,
        "exp": expires_at,
        "type": "access"
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )


# ============================================
# JWT ACCESS TOKEN VALIDATION
# ============================================

def verify_access_token(
    token: str
) -> dict | None:

    if not isinstance(token, str):
        return None

    if not token or len(token) > 4096:
        return None

    try:

        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM],
            issuer=JWT_ISSUER,
            audience=JWT_AUDIENCE,
            options={
                "require": [
                    "sub",
                    "jti",
                    "iss",
                    "aud",
                    "iat",
                    "nbf",
                    "exp",
                    "type"
                ]
            }
        )

        if payload.get("type") != "access":
            return None

        recruiter_id = int(payload["sub"])

        if recruiter_id <= 0:
            return None

        UUID(payload["jti"])

        return payload

    except (
        InvalidTokenError,
        ValueError,
        TypeError,
        KeyError,
        OverflowError
    ):
        return None
