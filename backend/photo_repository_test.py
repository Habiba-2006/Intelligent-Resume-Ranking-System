from io import BytesIO

from PIL import Image
from psycopg.errors import CheckViolation

from backend.database import get_connection

from backend.photo_repository import (
    save_candidate_photo,
    get_candidate_photo,
    build_photo_metadata
)

from backend.candidate_repository import (
    get_candidates,
    get_candidate_details
)


passed = 0
failed = 0


def check(description, condition):

    global passed, failed

    if condition:
        passed += 1
        print(f"PASS: {description}")
    else:
        failed += 1
        print(f"FAIL: {description}")


def create_test_photo():

    image = Image.new(
        "RGB",
        (200, 250),
        (100, 150, 200)
    )

    buffer = BytesIO()

    image.save(
        buffer,
        format="JPEG",
        quality=85
    )

    return {
        "photoFound": True,
        "photoBytes": buffer.getvalue(),
        "photoMimeType": "image/jpeg",
        "photoWidth": 200,
        "photoHeight": 250,
        "photoSource": "pdf"
    }


print("\nPHOTO DATABASE STORAGE TESTS")
print("=" * 55)


# Retrieve an existing candidate without a photo.

directory = get_candidates(limit=1)

candidate_id = directory["candidates"][0]["id"]

original_total = directory["totalCandidates"]

original_photo = get_candidate_photo(candidate_id)

if original_photo is not None:

    raise SystemExit(
        "Test cancelled: selected candidate "
        "already has a photograph."
    )


check(
    "Existing candidate retrieved",
    candidate_id > 0
)

check(
    "Existing candidate has no photograph",
    original_photo is None
)


photo = create_test_photo()


# Test storage inside a temporary transaction.

with get_connection() as connection:

    try:

        with connection.cursor() as cursor:

            saved = save_candidate_photo(
                cursor,
                candidate_id,
                photo
            )

            check(
                "Photograph saved successfully",
                saved is True
            )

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
                """,
                (candidate_id,)
            )

            row = cursor.fetchone()

            check(
                "Binary photograph data preserved",
                row[0] is not None
                and bytes(row[0]) == photo["photoBytes"]
            )

            check(
                "Correct MIME type stored",
                row[1] == "image/jpeg"
            )

            check(
                "Correct image width stored",
                row[2] == 200
            )

            check(
                "Correct image height stored",
                row[3] == 250
            )

            check(
                "Correct photograph source stored",
                row[4] == "pdf"
            )


            # Test image readability.

            readable = False

            if row[0] is not None:

                with Image.open(
                    BytesIO(bytes(row[0]))
                ) as image:

                    image.load()

                    readable = (
                        image.format == "JPEG"
                        and image.size == (200, 250)
                    )

            check(
                "Stored photograph is readable",
                readable
            )


            # Test invalid photograph inputs.

            invalid_cases = [

                (
                    "Missing photograph rejected",
                    None
                ),

                (
                    "Unsuccessful extraction rejected",
                    {"photoFound": False}
                ),

                (
                    "Invalid MIME type rejected",
                    {
                        **photo,
                        "photoMimeType": "image/png"
                    }
                ),

                (
                    "Oversized width rejected",
                    {
                        **photo,
                        "photoWidth": 500
                    }
                ),

                (
                    "Invalid height rejected",
                    {
                        **photo,
                        "photoHeight": 0
                    }
                ),

                (
                    "Invalid document source rejected",
                    {
                        **photo,
                        "photoSource": "txt"
                    }
                ),

                (
                    "Empty image rejected",
                    {
                        **photo,
                        "photoBytes": b""
                    }
                ),

                (
                    "Oversized image data rejected",
                    {
                        **photo,
                        "photoBytes": b"x" * 262145
                    }
                )

            ]

            for description, invalid_photo in invalid_cases:

                result = save_candidate_photo(
                    cursor,
                    candidate_id,
                    invalid_photo
                )

                check(
                    description,
                    result is False
                )


            # Verify invalid inputs did not overwrite
            # the previously stored photograph.

            cursor.execute(
                """
                SELECT photo_data
                FROM candidates
                WHERE id = %s
                """,
                (candidate_id,)
            )

            stored_photo = cursor.fetchone()[0]

            check(
                "Invalid inputs did not overwrite photo",
                stored_photo is not None
                and bytes(stored_photo) == photo["photoBytes"]
            )


            # Test database integrity constraint.

            constraint_rejected = False

            try:

                with connection.transaction():

                    cursor.execute(
                        """
                        UPDATE candidates
                        SET photo_width = 500
                        WHERE id = %s
                        """,
                        (candidate_id,)
                    )

            except CheckViolation:

                constraint_rejected = True

            check(
                "Database rejects invalid photo dimensions",
                constraint_rejected
            )


            # Test photograph URL metadata.

            metadata = build_photo_metadata(
                candidate_id,
                True
            )

            check(
                "Photograph URL uses correct candidate ID",
                metadata["photoUrl"]
                == f"/candidates/{candidate_id}/photo"
            )

            check(
                "Photograph availability is true",
                metadata["hasPhoto"] is True
            )


    finally:

        connection.rollback()

        print(
            "\nTemporary database changes rolled back."
        )


# Verify that no permanent changes remain.

restored_photo = get_candidate_photo(candidate_id)

check(
    "Original photograph state restored",
    restored_photo is None
)


profile = get_candidate_details(candidate_id)

check(
    "Candidate profile remains accessible",
    profile is not None
)

check(
    "Candidate profile uses fallback metadata",
    profile is not None
    and profile["hasPhoto"] is False
    and profile["photoUrl"] is None
)


current_total = get_candidates(
    limit=1
)["totalCandidates"]

check(
    "Original candidate count preserved",
    current_total == original_total
)


print("\n" + "=" * 55)

print(f"Total tests: {passed + failed}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")

if failed == 0:

    print("ALL PHOTO DATABASE TESTS PASSED")

else:

    print("SOME PHOTO DATABASE TESTS FAILED")


raise SystemExit(1 if failed else 0)