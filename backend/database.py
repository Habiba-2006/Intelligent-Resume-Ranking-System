import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv

# Load environment variables from backend/.env
ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(ENV_PATH)


def get_connection():
    """Create a connection to the resume ranking database."""
    return psycopg.connect(
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "5432")),
        dbname=os.getenv("DB_NAME", "resume_ranking_db"),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        connect_timeout=3,
    )


def test_connection():
    """Check that PostgreSQL is accessible."""
    try:
        with get_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT current_database(), current_user;")
                database, user = cursor.fetchone()

        print("PostgreSQL connection successful!")
        print(f"Database: {database}")
        print(f"User: {user}")

    except psycopg.Error as error:
        print(f"PostgreSQL connection failed: {error}")
        raise


if __name__ == "__main__":
    test_connection()
from contextvars import ContextVar
recruiter_context = ContextVar('recruiter_context', default=None)
_original_connection = get_connection
def get_connection():
    conn = _original_connection()
    rid = recruiter_context.get()
    if rid is not None:
        try:
            conn.execute('SET LOCAL ROLE resume_rank_app')
            conn.execute("SELECT set_config('resume.recruiter_id', %s, true)",(str(rid),))
        except Exception:
            conn.close(); raise
    return conn
