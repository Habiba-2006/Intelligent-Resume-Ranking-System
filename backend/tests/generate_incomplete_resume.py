
from pathlib import Path
from docx import Document


OUTPUT_DIR = (
    Path(__file__).resolve().parent / "test_resumes"
)

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def create_incomplete_resume():
    document = Document()

    document.add_heading("HAMZA ALI", 0)
    document.add_paragraph("Aspiring Software Developer")

    document.add_heading("TECHNICAL SKILLS", level=1)
    document.add_paragraph(
        "Python, C++, SQL, Git"
    )

    document.add_heading("PROJECTS", level=1)
    document.add_paragraph(
        "Student Management System: "
        "Created a student record management application."
    )

    # No experience, education or certifications provided.

    output_file = (
        OUTPUT_DIR / "incomplete_resume_hamza_ali.docx"
    )

    document.save(output_file)

    print(f"Created: {output_file}")


if __name__ == "__main__":
    create_incomplete_resume()
