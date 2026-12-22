from io import BytesIO
from PIL import Image, ImageDraw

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


def create_pdf(images):

    from pypdf import PdfReader, PdfWriter, Transformation

    writer = PdfWriter()

    page = writer.add_blank_page(
        width=595,
        height=842
    )

    for index, image in enumerate(images):

        buffer = BytesIO()

        image.convert("RGB").save(
            buffer,
            format="PDF"
        )

        buffer.seek(0)

        reader = PdfReader(buffer)

        page.merge_transformed_page(
            reader.pages[0],
            Transformation()
            .scale(0.4)
            .translate(30 + index * 150, 650)
        )

    output = BytesIO()

    writer.write(output)

    return output.getvalue()


print("\nPDF PHOTOGRAPH EXTRACTION TESTS")
print("=" * 50)


# Test 1: Single suitable image

image = create_test_image()

result = extract_resume_photo(
    "single_photo.pdf",
    create_pdf([image])
)

check(
    "Single suitable image detected",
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
    "Correct photograph source",
    result["photoSource"] == "pdf"
)

check(
    "Photograph bytes returned",
    isinstance(result["photoBytes"], bytes)
    and len(result["photoBytes"]) > 0
)


# Test 2: No embedded images

result = extract_resume_photo(
    "no_photo.pdf",
    create_pdf([])
)

check(
    "No image triggers fallback",
    result["photoFound"] is False
)


# Test 3: Small icon

icon = create_test_image(
    size=(40, 40)
)

result = extract_resume_photo(
    "small_icon.pdf",
    create_pdf([icon])
)

check(
    "Small icon rejected",
    result["photoFound"] is False
)


# Test 4: Wide banner

banner = create_test_image(
    size=(600, 150)
)

result = extract_resume_photo(
    "banner.pdf",
    create_pdf([banner])
)

check(
    "Wide banner rejected",
    result["photoFound"] is False
)


# Test 5: Simple logo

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
    "logo.pdf",
    create_pdf([logo])
)

check(
    "Simple logo rejected",
    result["photoFound"] is False
)


# Test 6: Multiple suitable images

result = extract_resume_photo(
    "multiple_images.pdf",
    create_pdf([
        create_test_image(variant=0),
        create_test_image(variant=1)
    ])
)

check(
    "Multiple suitable images trigger fallback",
    result["photoFound"] is False
)


# Test 7: Empty document

result = extract_resume_photo(
    "empty.pdf",
    b""
)

check(
    "Empty document handled safely",
    result["photoFound"] is False
)


# Test 8: Corrupted PDF

result = extract_resume_photo(
    "corrupted.pdf",
    b"This is not a valid PDF document."
)

check(
    "Corrupted PDF handled safely",
    result["photoFound"] is False
)


# Test 9: Unsupported format

result = extract_resume_photo(
    "resume.txt",
    b"Sample resume"
)

check(
    "Unsupported format handled safely",
    result["photoFound"] is False
)


# Test 10: Oversized document

result = extract_resume_photo(
    "oversized.pdf",
    b"x" * (10 * 1024 * 1024 + 1)
)

check(
    "Oversized document rejected",
    result["photoFound"] is False
)


# Final summary

print("\n" + "=" * 50)
print(f"Total tests: {passed + failed}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")

if failed == 0:
    print("ALL PDF PHOTO TESTS PASSED")
else:
    print("SOME PDF PHOTO TESTS FAILED")

raise SystemExit(1 if failed else 0)