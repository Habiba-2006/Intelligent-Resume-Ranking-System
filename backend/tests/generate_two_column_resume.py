
from pathlib import Path
from docx import Document
from docx.shared import Inches, Pt


OUTPUT_DIR = (
    Path(__file__).resolve().parent / "test_resumes"
)

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def create_two_column_resume():
    document = Document()

    document.add_heading("SARA AHMED", 0)
    document.add_paragraph("Full Stack Developer")

    # Create two-column layout using a Word table
    layout = document.add_table(rows=1, cols=2)
    layout.autofit = False

    left = layout.cell(0, 0)
    right = layout.cell(0, 1)

    left.width = Inches(2.2)
    right.width = Inches(4.0)

    # LEFT COLUMN
    left.text = ""

    left.add_paragraph(
        "TECHNICAL SKILLS",
        style="Heading 2"
    )
    left.add_paragraph(
        "Python, JavaScript, React, Node.js, SQL, Git"
    )

    left.add_paragraph(
        "EDUCATION",
        style="Heading 2"
    )
    left.add_paragraph(
        "BS Information Technology"
    )

    left.add_paragraph(
        "CERTIFICATIONS",
        style="Heading 2"
    )
    left.add_paragraph(
        "Python Certification - Example Academy"
    )

    # RIGHT COLUMN
    right.text = ""

    right.add_paragraph(
        "PROFESSIONAL SUMMARY",
        style="Heading 2"
    )
    right.add_paragraph(
        "Full stack developer with 3 years of experience."
    )

    right.add_paragraph(
        "PROFESSIONAL EXPERIENCE",
        style="Heading 2"
    )
    right.add_paragraph(
        "Full Stack Developer | DemoTech | "
        "Jan 2022 - Dec 2024"
    )

    right.add_paragraph(
        "PROJECTS",
        style="Heading 2"
    )
    right.add_paragraph(
        "E-Commerce Platform: "
        "Built an online shopping website."
    )

    output_file = (
        OUTPUT_DIR / "two_column_resume_sara_ahmed.docx"
    )

    document.save(output_file)

    print(f"Created: {output_file}")


if __name__ == "__main__":
    create_two_column_resume()
