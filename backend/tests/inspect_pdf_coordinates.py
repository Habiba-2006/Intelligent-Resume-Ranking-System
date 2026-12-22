
from pathlib import Path
from io import BytesIO

from pypdf import PdfReader


PDF_PATH = (
    Path(__file__).resolve().parent
    / "test_resumes"
    / "interleaved_resume_zain.pdf"
)


def inspect_coordinates():
    reader = PdfReader(BytesIO(PDF_PATH.read_bytes()))

    for page_number, page in enumerate(reader.pages, start=1):
        page_width = float(page.mediabox.width)

        print(f"\nPAGE {page_number}")
        print(f"Page width: {page_width:.2f}")
        print(f"Midpoint: {page_width / 2:.2f}")
        print("-" * 85)

        fragments = []

        def visitor(text, cm, tm, font_dict, font_size):
            if not text or not text.strip():
                return

            a, b, c, d, e, f = tm
            A, B, C, D, E, F = cm

            x = A * e + C * f + E
            y = B * e + D * f + F

            for line in text.splitlines():
                cleaned = line.strip()

                if cleaned:
                    fragments.append((x, y, cleaned))

        page.extract_text(visitor_text=visitor)

        for x, y, text in fragments:
            print(
                f"X={x:8.2f} | "
                f"Y={y:8.2f} | "
                f"{text}"
            )


if __name__ == "__main__":
    inspect_coordinates()
