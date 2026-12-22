
from pathlib import Path
from docx import Document
from docx.shared import Pt


OUTPUT_DIR = Path(__file__).resolve().parent / "test_resumes"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def create_table_resume():
    document = Document()

    document.add_heading("ALI RAZA", 0)
    document.add_paragraph("Python Backend Developer")

    document.add_heading("PROFESSIONAL SUMMARY", level=1)
    document.add_paragraph(
        "Backend developer with 2 years of experience."
    )

    document.add_heading("TECHNICAL SKILLS", level=1)

    skills_table = document.add_table(rows=1, cols=2)
    skills_table.style = "Table Grid"

    skills_table.rows[0].cells[0].text = "Category"
    skills_table.rows[0].cells[1].text = "Skills"

    skills = [
        ("Programming", "Python, SQL"),
        ("Frameworks", "FastAPI, Django"),
        ("Tools", "Git, Docker, PostgreSQL")
    ]

    for category, skill_list in skills:
        row = skills_table.add_row()
        row.cells[0].text = category
        row.cells[1].text = skill_list

    document.add_heading("PROFESSIONAL EXPERIENCE", level=1)
    document.add_paragraph(
        "Backend Developer | Demo Software House | "
        "Jan 2024 - Dec 2025"
    )

    document.add_heading("EDUCATION", level=1)
    document.add_paragraph(
        "BS Computer Science | Example University"
    )

    document.add_heading("PROJECTS", level=1)
    document.add_paragraph(
        "Inventory API: Built an inventory management API."
    )

    document.add_heading("CERTIFICATIONS", level=1)
    document.add_paragraph(
        "Python Certification - Example Academy"
    )

    output_file = OUTPUT_DIR / "table_resume_ali_raza.docx"
    document.save(output_file)

    print(f"Created: {output_file}")


if __name__ == "__main__":
    create_table_resume()
