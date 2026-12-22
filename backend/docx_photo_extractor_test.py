from io import BytesIO

from PIL import Image, ImageDraw
from docx import Document
from docx.shared import Inches

from backend.photo_extractor import extract_resume_photo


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


def create_test_image(variant=0, size=(240, 300)):

    image = Image.new("RGB", size)

    width, height = size

    for y in range(height):
        for x in range(width):

            image.putpixel(
                (x, y),
                (
                    (x + variant * 50) % 256,
                    y % 256,
                    (x + y) % 256
                )
            )

    return image


def image_to_buffer(image):

    buffer = BytesIO()

    image.save(buffer, format="PNG")

    buffer.seek(0)

    return buffer


def create_docx(images, inside_table=False):

    document = Document()

    document.add_heading("Ayesha Khan", level=1)

    document.add_paragraph(
        "Python Developer"
    )

    document.add_paragraph(
        "Skills: Python, SQL, FastAPI"
    )

    if inside_table:

        table = document.add_table(
            rows=1,
            cols=2
        )

        table.cell(0, 0).text = (
            "Candidate Information"
        )

        paragraph = table.cell(0, 1).paragraphs[0]

        for image in images:

            paragraph.add_run().add_picture(
                image_to_buffer(image),
                width=Inches(1.2)
            )

    else:

        for image in images:

            document.add_picture(
                image_to_buffer(image),
                width=Inches(1.2)
            )

    output = BytesIO()

    document.save(output)

    return output.getvalue()


print("\nDOCX PHOTOGRAPH EXTRACTION TESTS")
print("=" * 55)


# Test 1: Single suitable image

image = create_test_image()

result = extract_resume_photo(
    "single_photo.docx",
    create_docx([image])
)

check(
    "Single embedded image detected",
    result["photoFound"] is True
)

check(
    "Photograph converted to JPEG",
    result["photoMimeType"] == "image/jpeg"
)

check(
    "Photograph dimensions limited to 256 pixels",
    result["photoFound"]
    and result["photoWidth"] <= 256
    and result["photoHeight"] <= 256
)

check(
    "Correct DOCX photograph source",
    result["photoSource"] == "docx"
)

check(
    "Photograph bytes returned",
    isinstance(result["photoBytes"], bytes)
    and len(result["photoBytes"]) > 0
)


# Test 2: Image inside a table

result = extract_resume_photo(
    "table_photo.docx",
    create_docx(
        [create_test_image()],
        inside_table=True
    )
)

check(
    "Image inside DOCX table detected",
    result["photoFound"] is True
)


# Test 3: No embedded images

result = extract_resume_photo(
    "no_photo.docx",
    create_docx([])
)

check(
    "No image triggers fallback",
    result["photoFound"] is False
)


# Test 4: Small icon

result = extract_resume_photo(
    "small_icon.docx",
    create_docx([
        create_test_image(size=(40, 40))
    ])
)

check(
    "Small icon rejected",
    result["photoFound"] is False
)


# Test 5: Wide banner

result = extract_resume_photo(
    "banner.docx",
    create_docx([
        create_test_image(size=(600, 150))
    ])
)

check(
    "Wide banner rejected",
    result["photoFound"] is False
)


# Test 6: Simple logo

logo = Image.new(
    "RGB",
    (200, 200),
    "white"
)

draw = ImageDraw.Draw(logo)

draw.rectangle(
    (40, 40, 160, 160),
    fill="black"
)

result = extract_resume_photo(
    "logo.docx",
    create_docx([logo])
)

check(
    "Simple logo rejected",
    result["photoFound"] is False
)


# Test 7: Transparent image

transparent_image = Image.new(
    "RGBA",
    (240, 300),
    (0, 0, 0, 0)
)

transparent_image.paste(
    create_test_image().convert("RGBA"),
    (0, 0)
)

transparent_image.putpixel(
    (0, 0),
    (0, 0, 0, 0)
)

result = extract_resume_photo(
    "transparent.docx",
    create_docx([transparent_image])
)

check(
    "Transparent image rejected",
    result["photoFound"] is False
)


# Test 8: Multiple distinct images

result = extract_resume_photo(
    "multiple_images.docx",
    create_docx([
        create_test_image(variant=0),
        create_test_image(variant=1)
    ])
)

check(
    "Multiple distinct images trigger fallback",
    result["photoFound"] is False
)


# Test 9: Duplicate image

duplicate_image = create_test_image()

result = extract_resume_photo(
    "duplicate_photo.docx",
    create_docx([
        duplicate_image,
        duplicate_image
    ])
)

check(
    "Duplicate images handled correctly",
    result["photoFound"] is True
)


# Test 10: Suitable image and small icon

result = extract_resume_photo(
    "photo_and_icon.docx",
    create_docx([
        create_test_image(),
        create_test_image(size=(32, 32))
    ])
)

check(
    "Suitable image selected instead of small icon",
    result["photoFound"] is True
)


# Test 11: Empty document

result = extract_resume_photo(
    "empty.docx",
    b""
)

check(
    "Empty document handled safely",
    result["photoFound"] is False
)


# Test 12: Corrupted DOCX

result = extract_resume_photo(
    "corrupted.docx",
    b"This is not a valid DOCX document."
)

check(
    "Corrupted DOCX handled safely",
    result["photoFound"] is False
)


# Test 13: Oversized document

result = extract_resume_photo(
    "oversized.docx",
    b"x" * (10 * 1024 * 1024 + 1)
)

check(
    "Oversized document rejected",
    result["photoFound"] is False
)


# Final summary

print("\n" + "=" * 55)

print(f"Total tests: {passed + failed}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")

if failed == 0:
    print("ALL DOCX PHOTO TESTS PASSED")
else:
    print("SOME DOCX PHOTO TESTS FAILED")

raise SystemExit(1 if failed else 0)