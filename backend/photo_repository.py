from backend.database import get_connection
from psycopg.rows import dict_row


MAX_STORED_PHOTO_BYTES = 256 * 1024


def save_candidate_photo(
    cursor,
    candidate_id: int,
    photo_result: dict
) -> bool:
    """
    Store a normalized candidate photograph
    within the existing ranking transaction.
    """

    if not photo_result:
        return False

    if not photo_result.get("photoFound"):
        return False

    photo_data = photo_result.get("photoBytes")
    mime_type = photo_result.get("photoMimeType")
    width = photo_result.get("photoWidth")
    height = photo_result.get("photoHeight")
    source = photo_result.get("photoSource")

    if not isinstance(photo_data, bytes):
        return False

    if not (
        1 <= len(photo_data)
        <= MAX_STORED_PHOTO_BYTES
    ):
        return False

    if mime_type != "image/jpeg":
        return False

    if type(width) is not int:
        return False

    if type(height) is not int:
        return False

    if not (1 <= width <= 256):
        return False

    if not (1 <= height <= 256):
        return False

    if source not in ("pdf", "docx"):
        return False

    cursor.execute(
        """
        UPDATE candidates

        SET
            photo_data = %s,
            photo_mime_type = %s,
            photo_width = %s,
            photo_height = %s,
            photo_source = %s

        WHERE id = %s
        """,
        (
            photo_data,
            mime_type,
            width,
            height,
            source,
            candidate_id
        )
    )

    return cursor.rowcount == 1


def get_candidate_photo(candidate_id: int):
    """
    Retrieve the stored photograph for
    an individual candidate.
    """

    with get_connection() as connection:

        with connection.cursor(
            row_factory=dict_row
        ) as cursor:

            cursor.execute(
                """
                SELECT
                    photo_data,
                    photo_mime_type,
                    photo_width,
                    photo_height,
                    photo_source

                FROM candidates

                WHERE id = %s
                AND photo_data IS NOT NULL
                """,
                (candidate_id,)
            )

            row = cursor.fetchone()

            if row is None:
                return None

            return {
                "photoBytes": bytes(
                    row["photo_data"]
                ),
                "photoMimeType":
                    row["photo_mime_type"],
                "photoWidth":
                    row["photo_width"],
                "photoHeight":
                    row["photo_height"],
                "photoSource":
                    row["photo_source"]
            }


def build_photo_metadata(
    candidate_id: int,
    has_photo: bool
) -> dict:
    """
    Build lightweight, JSON-compatible
    photograph information.
    """

    return {
        "hasPhoto": bool(has_photo),

        "photoUrl": (
            f"/candidates/{candidate_id}/photo"
            if has_photo
            else None
        )
    }