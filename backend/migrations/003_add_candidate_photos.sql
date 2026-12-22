BEGIN;

ALTER TABLE candidates

    ADD COLUMN photo_data BYTEA,

    ADD COLUMN photo_mime_type VARCHAR(30),

    ADD COLUMN photo_width INTEGER,

    ADD COLUMN photo_height INTEGER,

    ADD COLUMN photo_source VARCHAR(10);


ALTER TABLE candidates

ADD CONSTRAINT candidates_photo_integrity_check

CHECK (

    (
        photo_data IS NULL
        AND photo_mime_type IS NULL
        AND photo_width IS NULL
        AND photo_height IS NULL
        AND photo_source IS NULL
    )

    OR

    (
        photo_data IS NOT NULL

        AND photo_mime_type IS NOT NULL
        AND photo_mime_type = 'image/jpeg'

        AND photo_width IS NOT NULL
        AND photo_width BETWEEN 1 AND 256

        AND photo_height IS NOT NULL
        AND photo_height BETWEEN 1 AND 256

        AND photo_source IS NOT NULL
        AND photo_source IN ('pdf', 'docx')

        AND OCTET_LENGTH(photo_data)
            BETWEEN 1 AND 262144
    )

);


COMMENT ON COLUMN candidates.photo_data IS
'Normalized candidate photograph for display only.
Never used for candidate scoring or ranking.';


COMMENT ON COLUMN candidates.photo_source IS
'Original document format from which the image was extracted.';


COMMIT;