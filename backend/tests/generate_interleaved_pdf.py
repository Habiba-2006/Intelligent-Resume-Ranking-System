
from pathlib import Path

from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4


OUTPUT_DIR = Path(__file__).resolve().parent / "test_resumes"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def create_interleaved_pdf():
    output_file = OUTPUT_DIR / "interleaved_resume_zain.pdf"

    pdf = canvas.Canvas(str(output_file), pagesize=A4)
    width, height = A4

    pdf.setFont("Helvetica-Bold", 20)
    pdf.drawString(45, height - 55, "ZAIN MALIK")

    pdf.setFont("Helvetica", 11)
    pdf.drawString(45, height - 75, "Software Developer")

    left_x = 45
    right_x = 290
    y = height - 120

    def write(x, y, text, heading=False):
        if heading:
            pdf.setFont("Helvetica-Bold", 11)
        else:
            pdf.setFont("Helvetica", 10)

        pdf.drawString(x, y, text)

    # Deliberately alternate between columns.
    write(left_x, y, "TECHNICAL SKILLS", True)
    write(right_x, y, "PROFESSIONAL SUMMARY", True)

    y -= 22
    write(left_x, y, "Python, JavaScript, SQL")
    write(right_x, y, "Developer with 2 years")

    y -= 17
    write(left_x, y, "React, Git, Docker")
    write(right_x, y, "of experience.")

    y -= 35
    write(left_x, y, "EDUCATION", True)
    write(right_x, y, "PROFESSIONAL EXPERIENCE", True)

    y -= 22
    write(left_x, y, "BS Software Engineering")
    write(right_x, y, "Software Developer")

    y -= 17
    write(right_x, y, "Jan 2024 - Dec 2025")

    y -= 35
    write(left_x, y, "CERTIFICATIONS", True)
    write(right_x, y, "PROJECTS", True)

    y -= 22
    write(left_x, y, "Python Certification")
    write(right_x, y, "Task Management System")

    pdf.save()

    print(f"Created: {output_file}")


if __name__ == "__main__":
    create_interleaved_pdf()
