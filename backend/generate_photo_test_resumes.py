from pathlib import Path
from io import BytesIO

from PIL import Image, ImageDraw, ImageFont

from docx import Document
from docx.shared import Inches


OUTPUT_DIR = (
    Path(__file__).resolve().parent
    / "tests"
    / "test_photo_resumes"
)

OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True
)


def create_test_portrait(variant=0):

    image = Image.new(
        "RGB",
        (240, 300),
        "white"
    )

    draw = ImageDraw.Draw(image)

    # Synthetic background with tonal variation.

    for y in range(300):

        shade = 150 + int(y * 0.30)

        draw.line(
            (0, y, 240, y),
            fill=(
                shade - 20,
                shade,
                min(255, shade + 15)
            )
        )

    skin = (
        (205, 165, 130)
        if variant == 0
        else (185, 140, 105)
    )

    # Shoulders and clothing.

    draw.ellipse(
        (20, 185, 220, 390),
        fill=(40, 65, 95)
    )

    # Neck.

    draw.rectangle(
        (95, 155, 145, 210),
        fill=skin
    )

    # Hair.

    draw.ellipse(
        (55, 25, 185, 185),
        fill=(45, 35, 30)
    )

    # Face.

    draw.ellipse(
        (70, 45, 170, 180),
        fill=skin
    )

    # Eyes.

    draw.ellipse(
        (90, 95, 105, 105),
        fill=(35, 30, 25)
    )

    draw.ellipse(
        (135, 95, 150, 105),
        fill=(35, 30, 25)
    )

    # Nose.

    draw.line(
        (120, 105, 115, 130, 125, 130),
        fill=(145, 105, 80),
        width=3
    )

    # Mouth.

    draw.arc(
        (100, 130, 140, 155),
        start=0,
        end=180,
        fill=(120, 65, 60),
        width=3
    )

    buffer = BytesIO()

    image.save(
        buffer,
        format="JPEG",
        quality=95
    )

    return buffer.getvalue()


def resume_lines(name, skills, experience):

    return [

        name,

        "Professional Summary",
        "Software developer with practical",
        "application development experience.",

        "Skills",
        skills,

        "Experience",
        f"{experience} years of experience",
        "Software Developer",

        "Education",
        "Bachelor of Computer Science",

        "Projects",
        "Inventory Management API",

        "Certifications",
        "Python Certification",

        "Additional Qualifications",
        "Communication, Teamwork"

    ]


def create_pdf_resume():

    # Generate a text-based PDF using a
    # minimal PDF writer with an embedded JPEG.

    photo = create_test_portrait(0)

    lines = resume_lines(
        "Ayesha Khan",
        "Python, SQL, Git, FastAPI",
        3
    )

    commands = [
        "q",
        "100 0 0 125 450 680 cm",
        "/Im1 Do",
        "Q",
        "BT",
        "/F1 12 Tf",
        "50 780 Td"
    ]

    for index, line in enumerate(lines):

        if index > 0:

            commands.append("0 -25 Td")

        escaped = (
            line.replace("\\", "\\\\")
            .replace("(", "\\(")
            .replace(")", "\\)")
        )

        commands.append(
            f"({escaped}) Tj"
        )

    commands.append("ET")

    content = "\n".join(
        commands
    ).encode("ascii")

    objects = [

        b"<< /Type /Catalog /Pages 2 0 R >>",

        b"<< /Type /Pages /Kids [3 0 R] "
        b"/Count 1 >>",

        b"<< /Type /Page /Parent 2 0 R "
        b"/MediaBox [0 0 595 842] "
        b"/Resources << "
        b"/Font << /F1 4 0 R >> "
        b"/XObject << /Im1 6 0 R >> "
        b">> /Contents 5 0 R >>",

        b"<< /Type /Font /Subtype /Type1 "
        b"/BaseFont /Helvetica >>",

        (
            f"<< /Length {len(content)} >>\n"
            "stream\n"
        ).encode("ascii")
        + content
        + b"\nendstream",

        (
            "<< /Type /XObject "
            "/Subtype /Image "
            "/Width 240 /Height 300 "
            "/ColorSpace /DeviceRGB "
            "/BitsPerComponent 8 "
            "/Filter /DCTDecode "
            f"/Length {len(photo)} >>\n"
            "stream\n"
        ).encode("ascii")
        + photo
        + b"\nendstream"

    ]

    pdf = bytearray(
        b"%PDF-1.4\n"
    )

    offsets = [0]

    for number, obj in enumerate(
        objects,
        start=1
    ):

        offsets.append(len(pdf))

        pdf.extend(
            f"{number} 0 obj\n".encode("ascii")
        )

        pdf.extend(obj)

        pdf.extend(b"\nendobj\n")

    xref_offset = len(pdf)

    pdf.extend(
        f"xref\n0 {len(offsets)}\n".encode("ascii")
    )

    pdf.extend(
        b"0000000000 65535 f \n"
    )

    for offset in offsets[1:]:

        pdf.extend(
            f"{offset:010d} 00000 n \n".encode(
                "ascii"
            )
        )

    pdf.extend(
        (
            "trailer\n"
            f"<< /Size {len(offsets)} "
            "/Root 1 0 R >>\n"
            "startxref\n"
            f"{xref_offset}\n"
            "%%EOF\n"
        ).encode("ascii")
    )

    path = OUTPUT_DIR / "photo_ayesha_khan.pdf"

    path.write_bytes(pdf)

    return path


def create_docx_resume(
    name,
    filename,
    skills,
    experience,
    include_photo
):

    document = Document()

    document.add_heading(
        name,
        level=0
    )

    if include_photo:

        photo = create_test_portrait(1)

        document.add_picture(
            BytesIO(photo),
            width=Inches(1.2)
        )

    lines = resume_lines(
        name,
        skills,
        experience
    )

    for line in lines[1:]:

        document.add_paragraph(line)

    path = OUTPUT_DIR / filename

    document.save(path)

    return path


files = [

    create_pdf_resume(),

    create_docx_resume(
        name="Ahmed Raza",
        filename="photo_ahmed_raza.docx",
        skills="Python, SQL, Git",
        experience=2,
        include_photo=True
    ),

    create_docx_resume(
        name="Sara Malik",
        filename="no_photo_sara_malik.docx",
        skills="Python, SQL",
        experience=1,
        include_photo=False
    )

]


print("\nPHOTO TEST RESUMES GENERATED")
print("=" * 55)

for path in files:

    print(f"Created: {path.name}")
    print(f"Size: {path.stat().st_size} bytes")

print("\nFolder:")
print(OUTPUT_DIR)