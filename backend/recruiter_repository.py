
from psycopg.rows import dict_row

from backend.database import get_connection
from backend.auth_schemas import RecruiterRegister


# ============================================
# RECRUITER DATABASE FIELDS
# ============================================

RECRUITER_FIELDS = """
    id,
    full_name,
    email,
    hashed_password,
    google_id,
    company,
    designation,
    industry,
    country,
    is_active,
    is_verified,
    created_at,
    updated_at
"""


# ============================================
# NORMALIZE EMAIL
# ============================================

def normalize_email(email: str) -> str:

    return str(email).strip().lower()


# ============================================
# FIND RECRUITER BY EMAIL
# ============================================

def get_recruiter_by_email(
    email: str
) -> dict | None:

    email = normalize_email(email)

    with get_connection() as conn:

        with conn.cursor(
            row_factory=dict_row
        ) as cursor:

            cursor.execute(
                f"""
                SELECT {RECRUITER_FIELDS}
                FROM recruiters
                WHERE email = %s
                """,
                (email,)
            )

            return cursor.fetchone()


# ============================================
# FIND RECRUITER BY ID
# ============================================

def get_recruiter_by_id(
    recruiter_id: int
) -> dict | None:

    with get_connection() as conn:

        with conn.cursor(
            row_factory=dict_row
        ) as cursor:

            cursor.execute(
                f"""
                SELECT {RECRUITER_FIELDS}
                FROM recruiters
                WHERE id = %s
                """,
                (recruiter_id,)
            )

            return cursor.fetchone()


# ============================================
# FIND RECRUITER BY GOOGLE ID
# ============================================

def get_recruiter_by_google_id(
    google_id: str
) -> dict | None:

    with get_connection() as conn:

        with conn.cursor(
            row_factory=dict_row
        ) as cursor:

            cursor.execute(
                f"""
                SELECT {RECRUITER_FIELDS}
                FROM recruiters
                WHERE google_id = %s
                """,
                (google_id,)
            )

            return cursor.fetchone()


# ============================================
# CHECK EMAIL AVAILABILITY
# ============================================

def recruiter_email_exists(
    email: str
) -> bool:

    email = normalize_email(email)

    with get_connection() as conn:

        with conn.cursor() as cursor:

            cursor.execute(
                """
                SELECT EXISTS (
                    SELECT 1
                    FROM recruiters
                    WHERE email = %s
                )
                """,
                (email,)
            )

            return cursor.fetchone()[0]


# ============================================
# CREATE PASSWORD-BASED RECRUITER
# ============================================

def create_recruiter(
    conn,
    data: RecruiterRegister,
    hashed_password: str
) -> dict | None:

    if not hashed_password.startswith("$argon2id$"):

        raise ValueError(
            "A valid Argon2id password hash is required."
        )

    with conn.cursor(
        row_factory=dict_row
    ) as cursor:

        cursor.execute(
            f"""
            INSERT INTO recruiters (
                full_name,
                email,
                hashed_password,
                company,
                designation,
                industry,
                country,
                is_active,
                is_verified
            )
            VALUES (
                %s, %s, %s, %s,
                %s, %s, %s,
                TRUE, FALSE
            )
            ON CONFLICT (email)
            DO NOTHING
            RETURNING {RECRUITER_FIELDS}
            """,
            (
                data.full_name,
                normalize_email(data.email),
                hashed_password,
                data.company,
                data.designation,
                data.industry,
                data.country
            )
        )

        return cursor.fetchone()


# ============================================
# MARK RECRUITER EMAIL AS VERIFIED
# ============================================

def mark_recruiter_verified(
    conn,
    recruiter_id: int
) -> bool:

    with conn.cursor() as cursor:

        cursor.execute(
            """
            UPDATE recruiters
            SET
                is_verified = TRUE,
                updated_at = NOW()
            WHERE id = %s
                AND is_active = TRUE
                AND is_verified = FALSE
            """,
            (recruiter_id,)
        )

        return cursor.rowcount > 0


# ============================================
# SAFE PUBLIC RECRUITER PROFILE
# ============================================

def build_recruiter_profile(
    recruiter: dict
) -> dict:

    return {
        "id": recruiter["id"],
        "full_name": recruiter["full_name"],
        "email": recruiter["email"],
        "company": recruiter.get("company"),
        "designation": recruiter.get("designation"),
        "industry": recruiter.get("industry"),
        "country": recruiter.get("country"),
        "is_active": recruiter["is_active"],
        "is_verified": recruiter["is_verified"],
        "google_linked": bool(
            recruiter.get("google_id")
        )
    }
