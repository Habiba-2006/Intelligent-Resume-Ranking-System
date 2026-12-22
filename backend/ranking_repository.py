import json

from psycopg.rows import dict_row
from backend.database import get_connection
from backend.photo_repository import (
    save_candidate_photo,
    build_photo_metadata,
)


# ==========================================
# SAVE RANKING SESSION
# ==========================================

def save_ranking_session(
    job,
    candidates,
    candidate_metadata,
    ranking_result,
    ranking_provisional,
    top_k=None,
    ai_summary=None,
    candidate_photos=None,
    saved_photo_metadata=None,
):
    """Save a completed ranking operation in PostgreSQL."""

    candidate_photos = candidate_photos or {}
    photo_metadata_by_id = {}

    with get_connection() as connection:
        with connection.cursor() as cursor:

            # Save job requirements.
            cursor.execute(
                """
                INSERT INTO jobs (
                    title,
                    required_skills,
                    minimum_experience,
                    requirements
                )
                VALUES (%s, %s::jsonb, %s, %s::jsonb)
                RETURNING id
                """,
                (
                    job.title,
                    json.dumps(job.requiredSkills),
                    job.requiredExperience,
                    job.model_dump_json(),
                ),
            )

            job_id = cursor.fetchone()[0]

            database_candidate_ids = {}

            metadata_by_id = {
                item["id"]: item
                for item in candidate_metadata
            }

            # Save candidates.
            for candidate in candidates:

                metadata = metadata_by_id[candidate.id]

                original_experience = metadata[
                    "originalExperience"
                ]

                cursor.execute(
                    """
                    INSERT INTO candidates (
                        full_name,
                        email,
                        phone,
                        skills,
                        experience_years,
                        education,
                        projects,
                        certifications,
                        additional_info
                    )
                    VALUES (
                        %s,
                        %s,
                        %s,
                        %s::jsonb,
                        %s,
                        %s::jsonb,
                        %s::jsonb,
                        %s::jsonb,
                        %s::jsonb
                    )
                    RETURNING id
                    """,
                    (
                        candidate.name,
                        getattr(candidate, 'email', None),
                        getattr(candidate, 'phone', None),
                        json.dumps(candidate.skills),
                        original_experience,
                        json.dumps(candidate.education),
                        json.dumps(candidate.projects),
                        json.dumps(candidate.certifications),
                        json.dumps({
                            "additionalQualifications":
                                candidate.additionalQualifications,
                            "warnings": metadata["warnings"],
                            "experienceSource":
                                metadata["experienceSource"],
                            "educationDetails":
                                getattr(candidate, "educationDetails", {}),
                            "originalCandidateId": candidate.id,
                        }),
                    ),
                )

                database_candidate_id = cursor.fetchone()[0]

                database_candidate_ids[
                    candidate.id
                ] = database_candidate_id

                # Save candidate photograph for display only.
                photo_saved = save_candidate_photo(
                    cursor,
                    database_candidate_id,
                    candidate_photos.get(candidate.id)
                )

                photo_metadata_by_id[candidate.id] = (
                    build_photo_metadata(
                        database_candidate_id,
                        photo_saved
                    )
                )

                # Save uploaded resume metadata.
                filename = metadata["filename"]
                extension = filename.rsplit(".", 1)[-1].lower()

                cursor.execute(
                    """
                    INSERT INTO uploaded_resumes (
                        candidate_id,
                        original_filename,
                        file_type,
                        extraction_status
                    )
                    VALUES (%s, %s, %s, %s)
                    """,
                    (
                        database_candidate_id,
                        filename,
                        extension,
                        "completed",
                    ),
                )

            # Save ranking session and original top-K.
            cursor.execute(
                """
                INSERT INTO ranking_sessions (
                    job_id,
                    total_candidates,
                    ranking_provisional,
                    ranking_consistent,
                    status,
                    top_k,
                    ai_summary,
                    processing_mode
                )
                VALUES (
                    %s, %s, %s, %s, %s, %s,
                    %s::jsonb, %s
                )
                RETURNING id
                """,
                (
                    job_id,
                    len(candidates),
                    ranking_provisional,
                    ranking_result.get("rankingConsistent"),
                    "completed",
                    top_k,
                    (
                        json.dumps(ai_summary)
                        if ai_summary is not None
                        else None
                    ),
                    (
                        ai_summary.get("processingMode")
                        if ai_summary is not None
                        else None
                    ),
                ),
            )

            session_id = cursor.fetchone()[0]

            # Save individual ranking results.
            for ranked in ranking_result["fullRanking"]:

                skill_analysis = ranked.get(
                    "skillAnalysis", {}
                )

                cursor.execute(
                    """
                    INSERT INTO ranking_results (
                        session_id,
                        candidate_id,
                        rank_position,
                        total_score,
                        matched_skills,
                        missing_skills,
                        score_breakdown,
                        ai_metadata
                    )
                    VALUES (
                        %s, %s, %s, %s,
                        %s::jsonb, %s::jsonb,
                        %s::jsonb, %s::jsonb
                    )
                    """,
                    (
                        session_id,
                        database_candidate_ids[ranked["id"]],
                        ranked["rank"],
                        ranked["score"],
                        json.dumps(
                            skill_analysis.get("matchedSkills", [])
                        ),
                        json.dumps(
                            skill_analysis.get("missingSkills", [])
                        ),
                        json.dumps(
                            ranked.get("breakdown", {})
                        ),
                        (
                            json.dumps(
                                metadata_by_id[ranked["id"]]["aiMetadata"]
                            )
                            if metadata_by_id[ranked["id"]].get(
                                "aiMetadata"
                            ) is not None
                            else None
                        ),
                    ),
                )

        # Commit only after all operations succeed.
        connection.commit()

    if saved_photo_metadata is not None:
        saved_photo_metadata.update(
            photo_metadata_by_id
        )

    return session_id


# ==========================================
# GET ALL RANKING SESSIONS
# ==========================================

def get_ranking_history(limit=50, offset=0):
    """Retrieve previous ranking sessions."""

    with get_connection() as connection:
        with connection.cursor(
            row_factory=dict_row
        ) as cursor:

            cursor.execute(
                """
                SELECT
                    rs.id AS "sessionId",
                    j.title AS "jobTitle",
                    rs.total_candidates AS "totalCandidates",
                    rs.ranking_provisional AS "rankingProvisional",
                    rs.ranking_consistent AS "rankingConsistent",
                    rs.top_k AS "topK",
                    rs.status,
                    rs.created_at AS "createdAt",
                    (
                        SELECT MAX(rr.total_score)
                        FROM ranking_results rr
                        WHERE rr.session_id = rs.id
                    ) AS "highestScore"
                FROM ranking_sessions rs
                JOIN jobs j
                    ON rs.job_id = j.id
                ORDER BY rs.created_at DESC, rs.id DESC
                LIMIT %s OFFSET %s
                """,
                (limit, offset),
            )

            sessions = cursor.fetchall()

            cursor.execute(
                """
                SELECT COUNT(*) AS total
                FROM ranking_sessions
                """
            )

            total = cursor.fetchone()["total"]

    return {
        "totalSessions": total,
        "limit": limit,
        "offset": offset,
        "sessions": sessions,
    }


# ==========================================
# GET ONE RANKING SESSION
# ==========================================

def get_ranking_session(session_id):
    """Retrieve a saved ranking session and its results."""

    with get_connection() as connection:
        with connection.cursor(
            row_factory=dict_row
        ) as cursor:

            # Retrieve session and job information.
            cursor.execute(
                """
                SELECT
                    rs.id AS "sessionId",
                    j.title AS "jobTitle",
                    j.requirements AS "jobRequirements",
                    rs.ai_summary AS "aiSummary",
                    rs.processing_mode AS "processingMode",
                    rs.total_candidates AS "totalCandidates",
                    rs.ranking_provisional AS "rankingProvisional",
                    rs.ranking_consistent AS "rankingConsistent",
                    rs.top_k AS "topK",
                    rs.status,
                    rs.created_at AS "createdAt"
                FROM ranking_sessions rs
                JOIN jobs j
                    ON rs.job_id = j.id
                WHERE rs.id = %s
                """,
                (session_id,),
            )

            session = cursor.fetchone()

            if session is None:
                return None

            # Retrieve candidate ranking results.
            cursor.execute(
                """
                SELECT
                    c.id,
                    c.full_name AS name,
                    (c.photo_data IS NOT NULL) AS has_photo,
                    c.skills,
                    c.experience_years AS experience,
                    c.education,
                    c.projects,
                    c.certifications,
                    c.additional_info AS "additionalInfo",
                    rr.rank_position AS rank,
                    rr.total_score AS score,
                    rr.matched_skills AS "matchedSkills",
                    rr.missing_skills AS "missingSkills",
                    rr.score_breakdown AS breakdown,
                    rr.ai_metadata AS "aiMetadata",
                    ur.original_filename AS filename
                FROM ranking_results rr
                JOIN candidates c
                    ON rr.candidate_id = c.id
                LEFT JOIN LATERAL (
                    SELECT original_filename
                    FROM uploaded_resumes
                    WHERE candidate_id = c.id
                    ORDER BY id DESC
                    LIMIT 1
                ) ur ON TRUE
                WHERE rr.session_id = %s
                ORDER BY
                    rr.rank_position ASC,
                    rr.total_score DESC,
                    c.id ASC
                """,
                (session_id,),
            )

            rows = cursor.fetchall()

    full_ranking = []
    candidate_metadata = []

    for row in rows:

        matched_skills = row["matchedSkills"]
        missing_skills = row["missingSkills"]

        additional_info = row["additionalInfo"] or {}

        original_experience = (
            float(row["experience"])
            if row["experience"] is not None
            else None
        )

        experience_unknown = original_experience is None

        metadata = {
            "id": row["id"],
            "filename": row["filename"],
            "name": row["name"],
            "experienceUnknown": experience_unknown,
            "originalExperience": original_experience,
            "experienceUsedForScoring": (
                0.0
                if experience_unknown
                else original_experience
            ),
            "experienceSource": additional_info.get(
                "experienceSource", "unknown"
            ),
            "requiresExperienceVerification":
                experience_unknown,
            "warnings": additional_info.get("warnings", []),
            "aiMetadata": row["aiMetadata"],
            **build_photo_metadata(
                row["id"],
                row["has_photo"]
            ),
        }

        candidate_metadata.append(metadata)

        full_ranking.append({
            "id": row["id"],
            "name": row["name"],
            "rank": row["rank"],
            "score": row["score"],
            "breakdown": row["breakdown"],
            "skillAnalysis": {
                "matchedSkills": matched_skills,
                "missingSkills": missing_skills,
                "matchedCount": len(matched_skills),
                "requiredCount": (
                    len(matched_skills)
                    + len(missing_skills)
                ),
            },
            "resumeMetadata": metadata,
            **build_photo_metadata(
                row["id"],
                row["has_photo"]
            ),
        })

    # ======================================
    # RESTORE ORIGINAL TOP-K SELECTION
    # ======================================

    original_top_k = session["topK"]

    # Older sessions do not contain top-K information.
    top_k_defaulted = original_top_k is None

    effective_top_k = (
        3
        if top_k_defaulted
        else original_top_k
    )

    top_candidates = full_ranking[:effective_top_k]

    return {
        "sessionId": session["sessionId"],
        "jobTitle": session["jobTitle"],
        "jobRequirements": session["jobRequirements"],
        "aiSummary": session["aiSummary"],
        "processingMode": session["processingMode"],
        "uploadedResumes": session["totalCandidates"],
        "rankingProvisional": session["rankingProvisional"],
        "createdAt": session["createdAt"],
        "status": session["status"],

        "topK": original_top_k,
        "effectiveTopK": effective_top_k,
        "topKDefaulted": top_k_defaulted,

        "ranking": {
            "jobTitle": session["jobTitle"],
            "totalCandidates": session["totalCandidates"],
            "rankingConsistent": session["rankingConsistent"],
            "fullRanking": full_ranking,
            "topCandidates": top_candidates,
        },

        "candidateMetadata": candidate_metadata,
    }


# ==========================================
# DELETE RANKING SESSION
# ==========================================

def delete_ranking_session(session_id):
    """
    Permanently delete a ranking session and clean up
    its unreferenced database records.

    Preserve candidates and jobs referenced by other
    ranking sessions.

    Roll back the transaction if any operation fails.
    """

    if session_id < 1:
        raise ValueError(
            "Session ID must be positive."
        )

    with get_connection() as connection:
        with connection.cursor() as cursor:

            # ======================================
            # STEP 1: FIND AND LOCK THE SESSION
            # ======================================

            cursor.execute(
                """
                SELECT job_id
                FROM ranking_sessions
                WHERE id = %s
                FOR UPDATE
                """,
                (session_id,),
            )

            session = cursor.fetchone()

            if session is None:
                return None

            job_id = session[0]

            # ======================================
            # STEP 2: COLLECT ASSOCIATED CANDIDATES
            # ======================================

            cursor.execute(
                """
                SELECT DISTINCT candidate_id
                FROM ranking_results
                WHERE session_id = %s
                ORDER BY candidate_id
                """,
                (session_id,),
            )

            candidate_ids = [
                row[0]
                for row in cursor.fetchall()
            ]

            # Lock the associated job record.
            cursor.execute(
                """
                SELECT id
                FROM jobs
                WHERE id = %s
                FOR UPDATE
                """,
                (job_id,),
            )

            # Lock associated candidate records.
            if candidate_ids:
                cursor.execute(
                    """
                    SELECT id
                    FROM candidates
                    WHERE id = ANY(%s::bigint[])
                    ORDER BY id
                    FOR UPDATE
                    """,
                    (candidate_ids,),
                )

                cursor.fetchall()

            # Count ranking results before deletion.
            cursor.execute(
                """
                SELECT COUNT(*)
                FROM ranking_results
                WHERE session_id = %s
                """,
                (session_id,),
            )

            deleted_results = cursor.fetchone()[0]

            # ======================================
            # STEP 3: DELETE THE RANKING SESSION
            # ======================================

            # PostgreSQL automatically deletes associated
            # ranking_results through ON DELETE CASCADE.

            cursor.execute(
                """
                DELETE FROM ranking_sessions
                WHERE id = %s
                """,
                (session_id,),
            )

            deleted_sessions = cursor.rowcount

            if deleted_sessions != 1:
                raise RuntimeError(
                    "Ranking session deletion failed."
                )

            # ======================================
            # STEP 4: IDENTIFY UNUSED CANDIDATES
            # ======================================

            orphan_candidate_ids = []

            if candidate_ids:

                cursor.execute(
                    """
                    SELECT c.id
                    FROM candidates c
                    WHERE c.id = ANY(%s::bigint[])
                    AND NOT EXISTS (
                        SELECT 1
                        FROM ranking_results rr
                        WHERE rr.candidate_id = c.id
                    )
                    ORDER BY c.id
                    """,
                    (candidate_ids,),
                )

                orphan_candidate_ids = [
                    row[0]
                    for row in cursor.fetchall()
                ]

            # ======================================
            # STEP 5: DELETE UNUSED CANDIDATES
            # ======================================

            deleted_candidates = 0
            deleted_resumes = 0

            if orphan_candidate_ids:

                # Count resume metadata that will be
                # removed through cascading deletion.

                cursor.execute(
                    """
                    SELECT COUNT(*)
                    FROM uploaded_resumes
                    WHERE candidate_id = ANY(%s::bigint[])
                    """,
                    (orphan_candidate_ids,),
                )

                deleted_resumes = cursor.fetchone()[0]

                # Delete only candidates that are no
                # longer referenced by ranking results.

                cursor.execute(
                    """
                    DELETE FROM candidates c
                    WHERE c.id = ANY(%s::bigint[])
                    AND NOT EXISTS (
                        SELECT 1
                        FROM ranking_results rr
                        WHERE rr.candidate_id = c.id
                    )
                    """,
                    (orphan_candidate_ids,),
                )

                deleted_candidates = cursor.rowcount

                # Uploaded resume metadata is removed
                # automatically by ON DELETE CASCADE.

            # ======================================
            # STEP 6: DELETE UNUSED JOB REQUIREMENTS
            # ======================================

            cursor.execute(
                """
                DELETE FROM jobs j
                WHERE j.id = %s
                AND NOT EXISTS (
                    SELECT 1
                    FROM ranking_sessions rs
                    WHERE rs.job_id = j.id
                )
                """,
                (job_id,),
            )

            deleted_jobs = cursor.rowcount

        # ==========================================
        # STEP 7: COMMIT THE COMPLETE TRANSACTION
        # ==========================================

        connection.commit()

    return {
        "message": "Ranking session deleted successfully.",
        "sessionId": session_id,
        "deletedRecords": {
            "rankingSessions": deleted_sessions,
            "rankingResults": deleted_results,
            "candidates": deleted_candidates,
            "uploadedResumes": deleted_resumes,
            "jobs": deleted_jobs,
        },
        "preservedCandidates": (
            len(candidate_ids) - deleted_candidates
        ),
        "jobPreserved": deleted_jobs == 0,
    }


# ==========================================
# GET DASHBOARD STATISTICS
# ==========================================

def get_dashboard_stats():
    """
    Retrieve live dashboard statistics from PostgreSQL.

    Use one SQL statement to obtain a consistent
    snapshot of the stored recruitment records.

    Return null for score statistics when no ranking
    results are available.
    """

    with get_connection() as connection:
        with connection.cursor(
            row_factory=dict_row
        ) as cursor:

            cursor.execute(
                """
                WITH session_stats AS (
                    SELECT
                        COUNT(*) AS total_sessions,

                        COUNT(*) FILTER (
                            WHERE status = 'completed'
                        ) AS completed_sessions,

                        COUNT(*) FILTER (
                            WHERE status = 'completed'
                            AND ranking_provisional = TRUE
                        ) AS provisional_sessions,

                        COUNT(*) FILTER (
                            WHERE status = 'completed'
                            AND ranking_provisional = FALSE
                        ) AS finalized_sessions,

                        MAX(created_at) FILTER (
                            WHERE status = 'completed'
                        ) AS last_ranking_at

                    FROM ranking_sessions
                ),

                result_stats AS (
                    SELECT
                        COUNT(*) AS total_evaluations,

                        COUNT(DISTINCT rr.candidate_id)
                            AS ranked_candidates,

                        MAX(rr.total_score)
                            AS highest_score,

                        AVG(rr.total_score)
                            AS average_score

                    FROM ranking_results rr

                    JOIN ranking_sessions rs
                        ON rr.session_id = rs.id

                    WHERE rs.status = 'completed'
                )

                SELECT
                    (
                        SELECT COUNT(*)
                        FROM uploaded_resumes
                    ) AS "totalResumes",

                    (
                        SELECT COUNT(*)
                        FROM candidates
                    ) AS "totalCandidates",

                    (
                        SELECT COUNT(*)
                        FROM jobs
                    ) AS "totalJobs",

                    session_stats.total_sessions
                        AS "totalRankingSessions",

                    session_stats.completed_sessions
                        AS "completedSessions",

                    session_stats.provisional_sessions
                        AS "provisionalSessions",

                    session_stats.finalized_sessions
                        AS "finalizedSessions",

                    result_stats.total_evaluations
                        AS "totalEvaluations",

                    result_stats.ranked_candidates
                        AS "rankedCandidates",

                    result_stats.highest_score
                        AS "highestScore",

                    result_stats.average_score
                        AS "averageScore",

                    session_stats.last_ranking_at
                        AS "lastRankingAt"

                FROM session_stats

                CROSS JOIN result_stats
                """
            )

            stats = cursor.fetchone()

    # Convert numeric score values into
    # JSON-compatible Python values.

    highest_score = (
        round(float(stats["highestScore"]), 2)
        if stats["highestScore"] is not None
        else None
    )

    average_score = (
        round(float(stats["averageScore"]), 2)
        if stats["averageScore"] is not None
        else None
    )

    last_ranking_at = (
        stats["lastRankingAt"].isoformat()
        if stats["lastRankingAt"] is not None
        else None
    )

    return {
        "totalResumes": stats["totalResumes"],

        "totalCandidates": stats["totalCandidates"],

        "rankedCandidates": stats["rankedCandidates"],

        "totalJobs": stats["totalJobs"],

        "totalRankingSessions":
            stats["totalRankingSessions"],

        "totalEvaluations": stats["totalEvaluations"],

        "completedSessions": stats["completedSessions"],

        "provisionalSessions":
            stats["provisionalSessions"],

        "finalizedSessions": stats["finalizedSessions"],

        "highestScore": highest_score,

        "averageScore": average_score,

        "lastRankingAt": last_ranking_at,
    }