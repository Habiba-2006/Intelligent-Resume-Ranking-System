from io import BytesIO
from pathlib import Path
from hashlib import sha256
import warnings

from pypdf import PdfReader
from PIL import Image, ImageOps
from docx import Document
from docx.opc.constants import RELATIONSHIP_TYPE as RT


MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_IMAGE_PIXELS = 12_000_000
MAX_IMAGES_TO_INSPECT = 30

MIN_IMAGE_WIDTH = 100
MIN_IMAGE_HEIGHT = 100

MIN_ASPECT_RATIO = 0.60
MAX_ASPECT_RATIO = 1.35

PHOTO_MAX_SIZE = (256, 256)


def empty_photo_result(reason: str) -> dict:

    return {
        "photoFound": False,
        "photoBytes": None,
        "photoMimeType": None,
        "photoWidth": None,
        "photoHeight": None,
        "photoSource": None,
        "reason": reason
    }


def validate_photo(image_data: bytes):

    if not image_data:
        return None

    if len(image_data) > MAX_IMAGE_BYTES:
        return None

    try:
        with warnings.catch_warnings():

            warnings.simplefilter(
                "error",
                Image.DecompressionBombWarning
            )

            with Image.open(BytesIO(image_data)) as image:

                if image.format not in [
                    "JPEG",
                    "PNG",
                    "WEBP"
                ]:
                    return None

                width, height = image.size

                if width * height > MAX_IMAGE_PIXELS:
                    return None

                if getattr(image, "is_animated", False):
                    return None

                image.verify()

            with Image.open(BytesIO(image_data)) as image:

                image = ImageOps.exif_transpose(image)

                width, height = image.size

                if width < MIN_IMAGE_WIDTH:
                    return None

                if height < MIN_IMAGE_HEIGHT:
                    return None

                aspect_ratio = width / height

                if not (
                    MIN_ASPECT_RATIO
                    <= aspect_ratio
                    <= MAX_ASPECT_RATIO
                ):
                    return None

                if (
                    image.mode in ["RGBA", "LA"]
                    or "transparency" in image.info
                ):

                    rgba_image = image.convert("RGBA")

                    alpha = rgba_image.getchannel("A")

                    if alpha.getextrema()[0] < 255:
                        return None

                image = image.convert("RGB")

                preview = image.resize((64, 64))

                grayscale = preview.convert("L")

                histogram = grayscale.histogram()

                occupied_levels = sum(
                    1 for count in histogram
                    if count > 0
                )

                if occupied_levels < 40:
                    return None

                image.thumbnail(
                    PHOTO_MAX_SIZE,
                    Image.Resampling.LANCZOS
                )

                clean_image = Image.new(
                    "RGB",
                    image.size
                )

                clean_image.paste(image)

                output = BytesIO()

                clean_image.save(
                    output,
                    format="JPEG",
                    quality=85,
                    optimize=True
                )

                return {
                    "photoBytes": output.getvalue(),
                    "photoMimeType": "image/jpeg",
                    "photoWidth": clean_image.width,
                    "photoHeight": clean_image.height
                }

    except Exception:
        return None


def select_photo(
    image_candidates: list,
    source: str
) -> dict:

    valid_photos = []
    seen_images = set()

    for image_data in image_candidates:

        photo = validate_photo(image_data)

        if photo is None:
            continue

        image_hash = sha256(
            photo["photoBytes"]
        ).hexdigest()

        if image_hash in seen_images:
            continue

        seen_images.add(image_hash)

        valid_photos.append(photo)

    if not valid_photos:

        return empty_photo_result(
            "No suitable embedded photograph found."
        )

    if len(valid_photos) > 1:

        return empty_photo_result(
            "Multiple suitable images found. "
            "Unable to select a photograph reliably."
        )

    return {
        "photoFound": True,
        **valid_photos[0],
        "photoSource": source,
        "reason": None
    }


def extract_pdf_photo(
    file_content: bytes
) -> dict:

    try:
        reader = PdfReader(
            BytesIO(file_content)
        )

        if reader.is_encrypted:

            return empty_photo_result(
                "The PDF is password-protected."
            )

        if not reader.pages:

            return empty_photo_result(
                "The PDF contains no pages."
            )

        first_page = reader.pages[0]

        images = first_page.images

        if len(images) > MAX_IMAGES_TO_INSPECT:

            return empty_photo_result(
                "Too many embedded images to "
                "identify a photograph reliably."
            )

        image_candidates = []

        for image_file in images:

            try:

                if image_file.data:

                    image_candidates.append(
                        image_file.data
                    )

            except Exception:
                continue

        return select_photo(
            image_candidates,
            source="pdf"
        )

    except Exception:

        return empty_photo_result(
            "Unable to extract images from the PDF."
        )


def extract_docx_photo(
    file_content: bytes
) -> dict:
    """
    Extract embedded images referenced
    in the DOCX document body.

    Supports inline images, floating images
    and images inside tables.
    """

    try:

        document = Document(
            BytesIO(file_content)
        )

        image_candidates = []

        seen_relationships = set()

        image_elements = document.element.body.xpath(
            ".//a:blip"
        )

        if len(image_elements) > MAX_IMAGES_TO_INSPECT:

            return empty_photo_result(
                "Too many embedded images to "
                "identify a photograph reliably."
            )

        for element in image_elements:

            relationship_id = element.get(
                "{http://schemas.openxmlformats.org/"
                "officeDocument/2006/relationships}embed"
            )

            if not relationship_id:
                continue

            if relationship_id in seen_relationships:
                continue

            seen_relationships.add(
                relationship_id
            )

            try:

                relationship = document.part.rels.get(
                    relationship_id
                )

                if relationship is None:
                    continue

                if relationship.is_external:
                    continue

                if relationship.reltype != RT.IMAGE:
                    continue

                image_part = relationship.target_part

                if not image_part.content_type.startswith(
                    "image/"
                ):
                    continue

                image_data = image_part.blob

                if not image_data:
                    continue

                if len(image_data) > MAX_IMAGE_BYTES:
                    continue

                image_candidates.append(
                    image_data
                )

            except Exception:
                continue

        return select_photo(
            image_candidates,
            source="docx"
        )

    except Exception:

        return empty_photo_result(
            "Unable to extract images from "
            "the DOCX document."
        )


def extract_resume_photo(
    filename: str,
    file_content: bytes
) -> dict:

    if not file_content:

        return empty_photo_result(
            "The uploaded file is empty."
        )

    if len(file_content) > MAX_FILE_SIZE:

        return empty_photo_result(
            "The uploaded file exceeds 10 MB."
        )

    extension = Path(filename).suffix.lower()

    if extension == ".pdf":

        return extract_pdf_photo(file_content)

    if extension == ".docx":

        return extract_docx_photo(file_content)

    return empty_photo_result(
        "Unsupported file format."
    )