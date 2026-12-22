
from pathlib import Path
from io import BytesIO
from statistics import median

from pypdf import PdfReader
from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph


MAX_FILE_SIZE = 10 * 1024 * 1024


def organize_fragments(fragments):
    """
    Sort text from top to bottom,
    then left to right.
    """
    ordered = sorted(
        fragments,
        key=lambda item: (-round(item[1], 1), item[0])
    )

    return "\n".join(
        text for x, y, text in ordered
    )


def extract_pdf_text(file_content: bytes) -> str:
    """
    Extract PDF text using coordinate-based
    column detection where appropriate.
    """
    reader = PdfReader(BytesIO(file_content))
    extracted_pages = []

    for page in reader.pages:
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

        if not fragments:
            continue

        # Group horizontal starting positions.
        x_positions = sorted(
            set(round(x, 1) for x, y, text in fragments)
        )

        # Find the largest gap between text starts.
        largest_gap = 0
        split_x = None

        for i in range(len(x_positions) - 1):
            gap = x_positions[i + 1] - x_positions[i]

            if gap > largest_gap:
                largest_gap = gap
                split_x = (
                    x_positions[i] + x_positions[i + 1]
                ) / 2

        # Use two-column extraction only if the
        # separation between text starts is substantial.
        is_two_column = (
            split_x is not None
            and largest_gap >= 100
        )

        if is_two_column:
            top_y = max(y for x, y, text in fragments)

            header = []
            left = []
            right = []

            for x, y, text in fragments:
                if y >= top_y - 45:
                    header.append((x, y, text))
                elif x < split_x:
                    left.append((x, y, text))
                else:
                    right.append((x, y, text))

            if left and right:
                page_text = "\n".join(
                    part for part in [
                        organize_fragments(header),
                        organize_fragments(left),
                        organize_fragments(right)
                    ]
                    if part
                )
            else:
                page_text = page.extract_text() or ""

        else:
            page_text = page.extract_text() or ""

        if page_text.strip():
            extracted_pages.append(page_text.strip())

    return "\n".join(extracted_pages).strip()


def extract_table_text(table: Table) -> list[str]:
    """
    Extract table paragraphs and nested tables
    while preserving their order.
    """
    extracted_lines = []

    for row in table.rows:
        for cell in row.cells:
            for block in cell.iter_inner_content():

                if isinstance(block, Paragraph):
                    text = block.text.strip()

                    if text:
                        extracted_lines.append(text)

                elif isinstance(block, Table):
                    extracted_lines.extend(
                        extract_table_text(block)
                    )

    return extracted_lines


def extract_docx_text(file_content: bytes) -> str:
    """
    Extract DOCX paragraphs and tables
    in document order.
    """
    document = Document(BytesIO(file_content))
    extracted_parts = []

    for block in document.iter_inner_content():

        if isinstance(block, Paragraph):
            text = block.text.strip()

            if text:
                extracted_parts.append(text)

        elif isinstance(block, Table):
            extracted_parts.extend(
                extract_table_text(block)
            )

    return "\n".join(extracted_parts).strip()


def extract_resume_text(
    filename: str,
    file_content: bytes
) -> dict:
    """
    Validate and extract text from PDF/DOCX resumes.
    """
    extension = Path(filename).suffix.lower()

    if extension not in [".pdf", ".docx"]:
        raise ValueError(
            "Unsupported file format. "
            "Only PDF and DOCX are allowed."
        )

    if not file_content:
        raise ValueError(
            "The uploaded file is empty."
        )

    if len(file_content) > MAX_FILE_SIZE:
        raise ValueError(
            "File is too large. Maximum allowed size is 10 MB."
        )

    import subprocess
    try:
        donor = subprocess.run(["node", str(Path(__file__).parent / "donor_extractor" / "text.js"), extension], input=file_content, capture_output=True, timeout=25, check=True).stdout.decode("utf-8").strip()
    except (OSError, subprocess.SubprocessError, UnicodeError):
        donor = ""
    try:
        if extension == ".pdf":
            extracted_text = extract_pdf_text(file_content)
        else:
            extracted_text = extract_docx_text(file_content)

    except Exception as error:
        if donor:
            extracted_text = donor
        else:
            raise ValueError(
            "Unable to read the resume. "
            "The file may be corrupted or password-protected."
        ) from error

    if donor and (not extracted_text or (extension == ".pdf" and len(donor.split()) >= len(extracted_text.split()) * 0.85)):
        extracted_text = donor
    if not extracted_text:
        raise ValueError(
            "No readable text found in the resume. "
            "Scanned or image-only documents "
            "are not yet supported."
        )

    return {
        "filename": filename,
        "fileType": extension,
        "characterCount": len(extracted_text),
        "extractedText": extracted_text
    }
