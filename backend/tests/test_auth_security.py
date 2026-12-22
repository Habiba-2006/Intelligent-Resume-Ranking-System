
from datetime import datetime, timedelta, timezone
from uuid import uuid4

import jwt
import pytest

from fastapi import HTTPException

from backend.database import get_connection

from backend.security import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token,
    get_token_expiration,
    JWT_SECRET_KEY,
    JWT_ALGORITHM,
    JWT_ISSUER,
    JWT_AUDIENCE
)

from backend.session_service import (
    create_auth_session,
    validate_auth_session,
    revoke_auth_session,
    revoke_all_auth_sessions
)

from backend.dependencies import get_current_recruiter

from backend.rate_limit_service import (
    enforce_rate_limit,
    reset_rate_limit,
    hash_identifier
)


# ============================================
# TEMPORARY TEST RECRUITER
# ============================================

@pytest.fixture
def recruiter_id():

    email = f"security-test-{uuid4().hex}@example.com"

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                INSERT INTO recruiters (
                    full_name,
                    email,
                    hashed_password,
                    is_active,
                    is_verified
                )
                VALUES (%s, %s, %s, TRUE, TRUE)
                RETURNING id
                """,
                (
                    "Security Test Recruiter",
                    email,
                    hash_password("TestPassword123!")
                )
            )

            test_id = cursor.fetchone()[0]

        conn.commit()

    try:
        yield test_id

    finally:

        with get_connection() as conn:
            with conn.cursor() as cursor:

                cursor.execute(
                    """
                    DELETE FROM recruiters
                    WHERE id = %s AND email = %s
                    """,
                    (test_id, email)
                )

            conn.commit()


# ============================================
# TEMPORARY RATE LIMIT IDENTIFIER
# ============================================

@pytest.fixture
def rate_identifier():

    identifier = f"security-test-{uuid4().hex}"

    try:
        yield identifier

    finally:

        reset_rate_limit("login", identifier)


# ============================================
# PASSWORD TESTS
# ============================================

def test_password_hashing():

    password = "TestPassword123!"
    hashed = hash_password(password)

    assert hashed.startswith("$argon2id$")
    assert hashed != password
    assert verify_password(password, hashed)


def test_incorrect_password():

    hashed = hash_password("TestPassword123!")

    assert not verify_password(
        "IncorrectPassword", hashed
    )


def test_unique_password_hashes():

    password = "TestPassword123!"

    assert hash_password(password) != hash_password(
        password
    )


def test_null_password_hash():

    assert not verify_password(
        "TestPassword123!", None
    )


def test_invalid_password_length():

    with pytest.raises(ValueError):
        hash_password("short")

    with pytest.raises(ValueError):
        hash_password("a" * 129)


# ============================================
# JWT TEST HELPER
# ============================================

def build_test_token(**changes):

    now = datetime.now(timezone.utc)

    payload = {
        "sub": "1",
        "jti": str(uuid4()),
        "iss": JWT_ISSUER,
        "aud": JWT_AUDIENCE,
        "iat": now,
        "nbf": now,
        "exp": now + timedelta(minutes=30),
        "type": "access"
    }

    payload.update(changes)

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )


# ============================================
# JWT TESTS
# ============================================

def test_valid_jwt():

    session_id = uuid4()

    token = create_access_token(
        1,
        session_id,
        get_token_expiration()
    )

    payload = verify_access_token(token)

    assert payload is not None
    assert payload["sub"] == "1"
    assert payload["jti"] == str(session_id)


def test_invalid_jwt():

    assert verify_access_token(
        "invalid.token.value"
    ) is None


def test_expired_jwt():

    token = build_test_token(
        exp=datetime.now(timezone.utc)
        - timedelta(minutes=1)
    )

    assert verify_access_token(token) is None


def test_wrong_issuer():

    token = build_test_token(
        iss="another-application"
    )

    assert verify_access_token(token) is None


def test_wrong_audience():

    token = build_test_token(
        aud="another-api"
    )

    assert verify_access_token(token) is None


def test_wrong_token_type():

    token = build_test_token(type="refresh")

    assert verify_access_token(token) is None


def test_invalid_session_uuid():

    token = build_test_token(jti="invalid-uuid")

    assert verify_access_token(token) is None


def test_invalid_recruiter_id():

    token = build_test_token(sub="-1")

    assert verify_access_token(token) is None


def test_tampered_token():

    token = build_test_token()

    assert verify_access_token(token + "x") is None


def test_wrong_signing_key():

    token = jwt.encode(
        {
            "sub": "1",
            "jti": str(uuid4()),
            "iss": JWT_ISSUER,
            "aud": JWT_AUDIENCE,
            "iat": datetime.now(timezone.utc),
            "nbf": datetime.now(timezone.utc),
            "exp": get_token_expiration(),
            "type": "access"
        },
        "incorrect-secret-key-" * 4,
        algorithm=JWT_ALGORITHM
    )

    assert verify_access_token(token) is None


# ============================================
# DATABASE SESSION TESTS
# ============================================

def test_create_session(recruiter_id):

    result = create_auth_session(recruiter_id)

    assert result["access_token"]
    assert result["token_type"] == "bearer"

    recruiter = validate_auth_session(
        result["access_token"]
    )

    assert recruiter is not None
    assert recruiter["id"] == recruiter_id


def test_nonexistent_session(recruiter_id):

    token = create_access_token(
        recruiter_id,
        uuid4(),
        get_token_expiration()
    )

    assert validate_auth_session(token) is None


def test_revoke_individual_session(recruiter_id):

    result = create_auth_session(recruiter_id)

    token = result["access_token"]

    payload = verify_access_token(token)

    assert revoke_auth_session(
        payload["jti"],
        recruiter_id
    )

    assert validate_auth_session(token) is None


def test_revoke_all_sessions(recruiter_id):

    first = create_auth_session(recruiter_id)
    second = create_auth_session(recruiter_id)

    count = revoke_all_auth_sessions(recruiter_id)

    assert count == 2

    assert validate_auth_session(
        first["access_token"]
    ) is None

    assert validate_auth_session(
        second["access_token"]
    ) is None


def test_wrong_session_owner(recruiter_id):

    result = create_auth_session(recruiter_id)

    payload = verify_access_token(
        result["access_token"]
    )

    token = create_access_token(
        recruiter_id + 1,
        payload["jti"],
        get_token_expiration()
    )

    assert validate_auth_session(token) is None


def test_expired_database_session(recruiter_id):

    result = create_auth_session(recruiter_id)

    payload = verify_access_token(
        result["access_token"]
    )

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                UPDATE auth_sessions
                SET
                    created_at = NOW() - INTERVAL '2 hours',
                    expires_at = NOW() - INTERVAL '1 hour'
                WHERE id = %s
                    AND recruiter_id = %s
                """,
                (payload["jti"], recruiter_id)
            )

        conn.commit()

    assert validate_auth_session(
        result["access_token"]
    ) is None


# ============================================
# ACCOUNT RESTRICTION TESTS
# ============================================

def test_inactive_account(recruiter_id):

    result = create_auth_session(recruiter_id)

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                UPDATE recruiters
                SET is_active = FALSE
                WHERE id = %s
                """,
                (recruiter_id,)
            )

        conn.commit()

    assert validate_auth_session(
        result["access_token"]
    ) is None

    with pytest.raises(ValueError):
        create_auth_session(recruiter_id)


def test_unverified_account(recruiter_id):

    result = create_auth_session(recruiter_id)

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                UPDATE recruiters
                SET is_verified = FALSE
                WHERE id = %s
                """,
                (recruiter_id,)
            )

        conn.commit()

    assert validate_auth_session(
        result["access_token"]
    ) is None

    with pytest.raises(ValueError):
        create_auth_session(recruiter_id)


def test_missing_authentication():

    with pytest.raises(HTTPException) as error:

        get_current_recruiter(None)

    assert error.value.status_code == 401


# ============================================
# RATE LIMIT TESTS
# ============================================

def test_rate_limit_allowed_attempts(rate_identifier):

    for _ in range(5):

        enforce_rate_limit(
            "login", rate_identifier
        )


def test_rate_limit_blocking(rate_identifier):

    for _ in range(5):

        enforce_rate_limit(
            "login", rate_identifier
        )

    with pytest.raises(HTTPException) as error:

        enforce_rate_limit(
            "login", rate_identifier
        )

    assert error.value.status_code == 429

    assert int(
        error.value.headers["Retry-After"]
    ) > 0


def test_rate_limit_persistent_block(rate_identifier):

    for _ in range(5):

        enforce_rate_limit(
            "login", rate_identifier
        )

    for _ in range(2):

        with pytest.raises(HTTPException) as error:

            enforce_rate_limit(
                "login", rate_identifier
            )

        assert error.value.status_code == 429


def test_rate_limit_reset(rate_identifier):

    for _ in range(5):

        enforce_rate_limit(
            "login", rate_identifier
        )

    assert reset_rate_limit(
        "login", rate_identifier
    )

    enforce_rate_limit(
        "login", rate_identifier
    )


def test_rate_limit_window_expiration(rate_identifier):

    for _ in range(5):

        enforce_rate_limit(
            "login", rate_identifier
        )

    identifier_hash = hash_identifier(
        "login", rate_identifier
    )

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                UPDATE auth_rate_limits
                SET window_started_at =
                    NOW() - INTERVAL '16 minutes'
                WHERE action = 'login'
                    AND identifier_hash = %s
                """,
                (identifier_hash,)
            )

        conn.commit()

    enforce_rate_limit(
        "login", rate_identifier
    )


def test_rate_limit_block_expiration(rate_identifier):

    for _ in range(5):

        enforce_rate_limit(
            "login", rate_identifier
        )

    with pytest.raises(HTTPException):

        enforce_rate_limit(
            "login", rate_identifier
        )

    identifier_hash = hash_identifier(
        "login", rate_identifier
    )

    with get_connection() as conn:
        with conn.cursor() as cursor:

            cursor.execute(
                """
                UPDATE auth_rate_limits
                SET blocked_until =
                    NOW() - INTERVAL '1 minute'
                WHERE action = 'login'
                    AND identifier_hash = %s
                """,
                (identifier_hash,)
            )

        conn.commit()

    enforce_rate_limit(
        "login", rate_identifier
    )
