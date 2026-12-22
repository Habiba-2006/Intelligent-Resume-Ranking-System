
from pathlib import Path
from docx import Document
from docx.shared import Pt


OUTPUT_DIR = (
    Path(__file__).resolve().parent
    / "tests"
    / "test_job_descriptions"
)

OUTPUT_DIR.mkdir(
    parents=True,
    exist_ok=True
)


# ==========================================
# SIMPLE PDF GENERATOR
# No additional dependencies required
# ==========================================

def create_pdf(filename, lines):

    commands = [
        "BT",
        "/F1 11 Tf",
        "50 790 Td",
        "16 TL"
    ]

    for line in lines:

        escaped = (
            line.replace("\\", "\\\\")
            .replace("(", "\\(")
            .replace(")", "\\)")
        )

        commands.append(
            f"({escaped}) Tj"
        )

        commands.append("T*")

    commands.append("ET")

    stream = "\n".join(
        commands
    ).encode("ascii")

    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",

        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",

        (
            b"<< /Type /Page /Parent 2 0 R "
            b"/MediaBox [0 0 595 842] "
            b"/Resources << /Font << /F1 4 0 R >> >> "
            b"/Contents 5 0 R >>"
        ),

        (
            b"<< /Type /Font /Subtype /Type1 "
            b"/BaseFont /Helvetica >>"
        ),

        (
            f"<< /Length {len(stream)} >>\n"
            "stream\n"
        ).encode("ascii")
        + stream
        + b"\nendstream"
    ]

    pdf = bytearray(
        b"%PDF-1.4\n"
    )

    offsets = [0]

    for index, obj in enumerate(
        objects,
        start=1
    ):

        offsets.append(len(pdf))

        pdf.extend(
            f"{index} 0 obj\n".encode("ascii")
        )

        pdf.extend(obj)
        pdf.extend(b"\nendobj\n")

    xref_position = len(pdf)

    pdf.extend(
        f"xref\n0 {len(offsets)}\n".encode("ascii")
    )

    pdf.extend(
        b"0000000000 65535 f \n"
    )

    for offset in offsets[1:]:

        pdf.extend(
            f"{offset:010d} 00000 n \n".encode("ascii")
        )

    pdf.extend(
        (
            f"trailer\n"
            f"<< /Size {len(offsets)} /Root 1 0 R >>\n"
            f"startxref\n{xref_position}\n"
            f"%%EOF\n"
        ).encode("ascii")
    )

    path = OUTPUT_DIR / filename
    path.write_bytes(pdf)

    print("Created:", path.name)


# ==========================================
# TEST 1: STANDARD TECHNICAL PDF
# ==========================================

create_pdf(
    "python_backend_developer.pdf",
    [
        "Python Backend Developer",
        "",
        "REQUIRED QUALIFICATIONS",
        "Python, FastAPI and PostgreSQL.",
        "2-4 years of professional experience.",
        "Bachelor's degree in Computer Science or IT.",
        "",
        "PREFERRED QUALIFICATIONS",
        "Docker and AWS knowledge.",
        "REST API development projects.",
        "AWS certification.",
        "",
        "ADDITIONAL REQUIREMENTS",
        "Strong communication skills.",
        "Ability to work in a team.",
        "",
        "ABOUT THE COMPANY",
        "Our company uses React and Kubernetes.",
        "",
        "BENEFITS",
        "Competitive salary.",
        "Flexible working hours."
    ]
)


# ==========================================
# TEST 2: NON-IT DOCX
# ==========================================

document = Document()

document.add_heading(
    "Digital Marketing Specialist",
    level=0
)

document.add_heading(
    "Required Skills",
    level=1
)

for skill in [
    "Digital Marketing",
    "SEO",
    "Content Writing",
    "Social Media Management",
    "Market Research",
    "Microsoft Excel"
]:

    document.add_paragraph(
        skill,
        style="List Bullet"
    )

document.add_heading(
    "Required Experience",
    level=1
)

document.add_paragraph(
    "Minimum 3 years of professional experience."
)

document.add_heading(
    "Required Education",
    level=1
)

document.add_paragraph(
    "Bachelor's degree in Marketing or Business."
)

document.add_heading(
    "Preferred Qualifications",
    level=1
)

document.add_paragraph(
    "Graphic Design and Google Analytics."
)

document.add_heading(
    "Preferred Projects",
    level=1
)

document.add_paragraph(
    "Brand Awareness Campaign"
)

document.add_heading(
    "Preferred Certifications",
    level=1
)

document.add_paragraph(
    "Digital Marketing Certification"
)

document.add_heading(
    "Additional Requirements",
    level=1
)

document.add_paragraph(
    "Strong communication skills."
)

document.add_paragraph(
    "Ability to manage time effectively."
)

document.add_heading(
    "Benefits",
    level=1
)

document.add_paragraph(
    "Annual bonus and flexible working hours."
)

path = (
    OUTPUT_DIR
    / "digital_marketing_specialist.docx"
)

document.save(path)

print("Created:", path.name)


# ==========================================
# TEST 3: INCOMPLETE REQUIREMENTS PDF
# ==========================================

create_pdf(
    "junior_software_developer.pdf",
    [
        "Junior Software Developer",
        "",
        "REQUIRED SKILLS",
        "Python or Java.",
        "SQL",
        "Git",
        "",
        "PREFERRED QUALIFICATIONS",
        "Docker is a plus.",
        "",
        "EDUCATION",
        "No Bachelor's degree required.",
        "",
        "ADDITIONAL REQUIREMENTS",
        "Ability to work in a team.",
        "",
        "ABOUT THE COMPANY",
        "Our engineering team uses React."
    ]
)


# ==========================================
# TEST 4: TABLE-BASED DOCX
# ==========================================

document = Document()

document.add_heading(
    "Data Analyst",
    level=0
)

table = document.add_table(
    rows=0,
    cols=2
)

table.style = "Table Grid"

requirements = [
    (
        "Required Skills",
        "Python, SQL, Microsoft Excel, Power BI"
    ),
    (
        "Required Experience",
        "At least 2 years of professional experience."
    ),
    (
        "Required Education",
        "Bachelor's degree in Statistics."
    ),
    (
        "Preferred Qualifications",
        "Tableau"
    ),
    (
        "Preferred Projects",
        "Sales Analysis Dashboard"
    ),
    (
        "Preferred Certifications",
        "Microsoft Power BI Data Analyst Certification"
    ),
    (
        "Additional Requirements",
        "Strong communication skills."
    )
]

for heading, content in requirements:

    cells = table.add_row().cells

    cells[0].text = heading
    cells[1].text = content

path = OUTPUT_DIR / "data_analyst_table.docx"

document.save(path)

print("Created:", path.name)


# ==========================================
# FINAL SUMMARY
# ==========================================

print("\n" + "=" * 60)
print("TEST JOB DESCRIPTIONS CREATED")
print("=" * 60)

for path in sorted(
    OUTPUT_DIR.iterdir()
):

    if path.is_file():

        print(
            f"{path.name}: "
            f"{path.stat().st_size} bytes"
        )

print("\nLocation:", OUTPUT_DIR)
print("=" * 60)
