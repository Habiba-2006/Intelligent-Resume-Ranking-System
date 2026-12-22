
from pathlib import Path

from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor


OUTPUT_DIR = Path(__file__).resolve().parent / "test_resumes"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def create_two_column_pdf():
    output_file = OUTPUT_DIR / "two_column_resume_fatima_noor.pdf"

    pdf = canvas.Canvas(str(output_file), pagesize=A4)
    width, height = A4

    navy = HexColor("#234B78")
    dark = HexColor("#222222")

    # Header
    pdf.setFillColor(navy)
    pdf.setFont("Helvetica-Bold", 22)
    pdf.drawString(45, height - 55, "FATIMA NOOR")

    pdf.setFillColor(dark)
    pdf.setFont("Helvetica", 11)
    pdf.drawString(
        45, height - 75, "Python Backend Developer"
    )

    # Column positions
    left_x = 45
    right_x = 265
    top_y = height - 120

    def heading(x, y, text):
        pdf.setFillColor(navy)
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawString(x, y, text)
        return y - 22

    def line(x, y, text):
        pdf.setFillColor(dark)
        pdf.setFont("Helvetica", 10)
        pdf.drawString(x, y, text)
        return y - 17

    # LEFT COLUMN
    y = top_y

    y = heading(left_x, y, "TECHNICAL SKILLS")
    y = line(left_x, y, "Python, SQL, FastAPI")
    y = line(left_x, y, "Docker, Git, PostgreSQL")

    y -= 15
    y = heading(left_x, y, "EDUCATION")
    y = line(left_x, y, "BS Computer Science")

    y -= 15
    y = heading(left_x, y, "CERTIFICATIONS")
    y = line(left_x, y, "Python Certification")

    # RIGHT COLUMN
    y = top_y

    y = heading(right_x, y, "PROFESSIONAL SUMMARY")
    y = line(right_x, y, "Backend developer with")
    y = line(right_x, y, "3 years of experience.")

    y -= 15
    y = heading(right_x, y, "PROFESSIONAL EXPERIENCE")
    y = line(right_x, y, "Backend Developer")
    y = line(right_x, y, "Jan 2022 - Dec 2024")

    y -= 15
    y = heading(right_x, y, "PROJECTS")
    y = line(right_x, y, "Inventory Management API")

    pdf.save()

    print(f"Created: {output_file}")


if __name__ == "__main__":
    create_two_column_pdf()
