from psycopg.rows import dict_row

from backend.database import get_connection
from backend.photo_repository import build_photo_metadata


def get_candidates(
    limit=50,
    offset=0,
    search="",
    education="",
    min_experience=None,
    max_experience=None,
):
    """Retrieve candidate records with search and filters."""

    conditions = []
    parameters = []

    search = search.strip()
    education = education.strip()

    if search:
        conditions.append(
            """
            (
                c.full_name ILIKE %s
                OR EXISTS (
                    SELECT 1
                    FROM jsonb_array_elements_text(c.skills) AS skill(value)
                    WHERE skill.value ILIKE %s
                )
            )
            """
        )

        search_value = f"%{search}%"
        parameters.extend([search_value, search_value])

    if education:
        conditions.append("c.education::text ILIKE %s")
        parameters.append(f"%{education}%")

    if min_experience is not None:
        conditions.append("c.experience_years >= %s")
        parameters.append(min_experience)

    if max_experience is not None:
        conditions.append("c.experience_years <= %s")
        parameters.append(max_experience)

    where_clause = ""

    if conditions:
        where_clause = "WHERE " + " AND ".join(conditions)

    with get_connection() as connection:
        with connection.cursor(row_factory=dict_row) as cursor:

            # Count matching candidate records
            cursor.execute(
                f"""
                SELECT COUNT(*) AS total
                FROM candidates c
                {where_clause}
                """,
                parameters,
            )

            total_candidates = cursor.fetchone()["total"]

            # Retrieve candidate records
            cursor.execute(
                f"""
                SELECT
                    c.id,
                    c.full_name,
                    (c.photo_data IS NOT NULL) AS has_photo,
                    c.email,
                    c.phone,
                    c.skills,
                    c.experience_years,
                    c.education,
                    c.additional_info,
                    c.created_at,

                    (
                        SELECT COUNT(*)
                        FROM ranking_results rr
                        WHERE rr.candidate_id = c.id
                    ) AS ranking_count,

                    (
                        SELECT ur.original_filename
                        FROM uploaded_resumes ur
                        WHERE ur.candidate_id = c.id
                        ORDER BY ur.uploaded_at DESC, ur.id DESC
                        LIMIT 1
                    ) AS resume_filename

                FROM candidates c

                {where_clause}

                ORDER BY c.created_at DESC, c.id DESC

                LIMIT %s OFFSET %s
                """,
                [*parameters, limit, offset],
            )

            rows = cursor.fetchall()

            candidates = []

            for row in rows:
                candidates.append(
                    {
                        "id": row["id"],
                        "name": row["full_name"],
                        **build_photo_metadata(
                            row["id"],
                            row["has_photo"]
                        ),
                        "email": row["email"],
                        "phone": row["phone"],
                        "skills": row["skills"] or [],
                        "experience": (
                            float(row["experience_years"])
                            if row["experience_years"] is not None
                            else None
                        ),
                        "education": row["education"],
                        "educationDetails": (
                            row["additional_info"] or {}
                        ).get("educationDetails", {}),
                        "rankingCount": row["ranking_count"],
                        "resumeFilename": row["resume_filename"],
                        "createdAt": row["created_at"].isoformat(),
                    }
                )

            return {
                "totalCandidates": total_candidates,
                "limit": limit,
                "offset": offset,
                "candidates": candidates,
            }


def get_candidate_details(candidate_id):
    """Retrieve a complete candidate profile."""

    with get_connection() as connection:
        with connection.cursor(row_factory=dict_row) as cursor:

            # Retrieve candidate information
            cursor.execute(
                """
                SELECT
                    id,
                    full_name,
                    (photo_data IS NOT NULL) AS has_photo,
                    email,
                    phone,
                    skills,
                    experience_years,
                    education,
                    projects,
                    certifications,
                    additional_info,
                    created_at
                FROM candidates
                WHERE id = %s
                """,
                (candidate_id,),
            )

            candidate = cursor.fetchone()

            if candidate is None:
                return None

            # Retrieve uploaded resume information
            cursor.execute(
                """
                SELECT
                    id,
                    original_filename,
                    file_type,
                    file_size_bytes,
                    extraction_method,
                    extraction_status,
                    uploaded_at
                FROM uploaded_resumes
                WHERE candidate_id = %s
                ORDER BY uploaded_at DESC, id DESC
                """,
                (candidate_id,),
            )

            resume_rows = cursor.fetchall()

            resumes = []

            for row in resume_rows:
                resumes.append(
                    {
                        "id": row["id"],
                        "filename": row["original_filename"],
                        "fileType": row["file_type"],
                        "fileSizeBytes": row["file_size_bytes"],
                        "extractionMethod": row["extraction_method"],
                        "extractionStatus": row["extraction_status"],
                        "uploadedAt": row["uploaded_at"].isoformat(),
                    }
                )

            # Retrieve historical ranking results
            cursor.execute(
                """
                SELECT
                    rr.id,
                    rr.session_id,
                    rr.rank_position,
                    rr.total_score,
                    rr.matched_skills,
                    rr.missing_skills,
                    rr.score_breakdown,
                    rr.created_at,
                    j.title AS job_title,
                    rs.total_candidates,
                    rs.ranking_provisional,
                    rs.ranking_consistent,
                    rs.status

                FROM ranking_results rr

                JOIN ranking_sessions rs
                    ON rr.session_id = rs.id

                JOIN jobs j
                    ON rs.job_id = j.id

                WHERE rr.candidate_id = %s

                ORDER BY rr.created_at DESC, rr.id DESC
                """,
                (candidate_id,),
            )

            ranking_rows = cursor.fetchall()

            ranking_history = []

            for row in ranking_rows:
                ranking_history.append(
                    {
                        "id": row["id"],
                        "sessionId": row["session_id"],
                        "jobTitle": row["job_title"],
                        "rank": row["rank_position"],
                        "score": round(float(row["total_score"]), 2),
                        "totalCandidates": row["total_candidates"],
                        "matchedSkills": row["matched_skills"] or [],
                        "missingSkills": row["missing_skills"] or [],
                        "scoreBreakdown": row["score_breakdown"] or {},
                        "rankingProvisional": row["ranking_provisional"],
                        "rankingConsistent": row["ranking_consistent"],
                        "status": row["status"],
                        "createdAt": row["created_at"].isoformat(),
                    }
                )

            additional_info = candidate["additional_info"] or {}

            return {
                "id": candidate["id"],
                "name": candidate["full_name"],
                **build_photo_metadata(
                    candidate["id"],
                    candidate["has_photo"]
                ),
                "email": candidate["email"],
                "phone": candidate["phone"],
                "skills": candidate["skills"] or [],
                "experience": (
                    float(candidate["experience_years"])
                    if candidate["experience_years"] is not None
                    else None
                ),
                "education": candidate["education"],
                "educationDetails": additional_info.get(
                    "educationDetails", {}
                ),
                "projects": candidate["projects"] or [],
                "certifications": candidate["certifications"] or [],
                "additionalQualifications": additional_info.get(
                    "additionalQualifications", []
                ),
                "warnings": additional_info.get("warnings", []),
                "experienceSource": additional_info.get(
                    "experienceSource"
                ),
                "createdAt": candidate["created_at"].isoformat(),
                "totalRankings": len(ranking_history),
                "resumes": resumes,
                "rankingHistory": ranking_history,
            }


def get_candidate_statistics():
    """Retrieve summary statistics for the Candidates directory."""

    with get_connection() as connection:
        with connection.cursor(row_factory=dict_row) as cursor:

            cursor.execute(
                """
                SELECT
                    COUNT(*) AS total_candidates,

                    COUNT(*) FILTER (
                        WHERE experience_years IS NOT NULL
                    ) AS known_experience,

                    COUNT(*) FILTER (
                        WHERE experience_years IS NULL
                    ) AS unknown_experience,

                    AVG(experience_years) AS average_experience,

                    (
                        SELECT COUNT(DISTINCT candidate_id)
                        FROM ranking_results
                    ) AS ranked_candidates,

                    (
                        SELECT COUNT(DISTINCT session_id)
                        FROM ranking_results
                    ) AS ranking_sessions

                FROM candidates
                """
            )

            row = cursor.fetchone()

            return {
                "totalCandidates": row["total_candidates"],
                "rankedCandidates": row["ranked_candidates"],
                "rankingSessions": row["ranking_sessions"],
                "knownExperience": row["known_experience"],
                "unknownExperience": row["unknown_experience"],
                "averageExperience": (
                    round(float(row["average_experience"]), 2)
                    if row["average_experience"] is not None
                    else None
                ),
            }