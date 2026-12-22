
import unittest
from pathlib import Path

from backend.resume_extractor import extract_resume_text
from backend.resume_parser import parse_resume


TEST_DIR = Path(__file__).resolve().parent / "test_resumes"


class TestResumeExtractor(unittest.TestCase):

    def load_resume(self, filename):
        file_path = TEST_DIR / filename

        self.assertTrue(
            file_path.is_file(),
            f"Test resume not found: {file_path}"
        )

        return extract_resume_text(
            filename,
            file_path.read_bytes()
        )

    def test_table_resume_reading_order(self):
        result = self.load_resume(
            "table_resume_ali_raza.docx"
        )

        text = result["extractedText"]

        self.assertLess(
            text.index("TECHNICAL SKILLS"),
            text.index("Programming")
        )

        self.assertLess(
            text.index("Programming"),
            text.index("PROFESSIONAL EXPERIENCE")
        )

    def test_table_resume_candidate(self):
        result = self.load_resume(
            "table_resume_ali_raza.docx"
        )

        candidate = parse_resume(
            result["extractedText"]
        )

        self.assertEqual(candidate["name"], "Ali Raza")
        self.assertEqual(candidate["experience"], 2)
        self.assertEqual(candidate["education"], "Bachelor")

        self.assertEqual(
            set(candidate["skills"]),
            {
                "Python", "SQL", "FastAPI",
                "Django", "Git", "Docker",
                "PostgreSQL"
            }
        )

        self.assertEqual(
            candidate["projects"],
            ["Inventory API"]
        )

        self.assertEqual(
            candidate["certifications"],
            ["Python Certification"]
        )

    def test_two_column_reading_order(self):
        result = self.load_resume(
            "two_column_resume_sara_ahmed.docx"
        )

        text = result["extractedText"]

        self.assertIn(
            "TECHNICAL SKILLS\nPython",
            text
        )

        self.assertIn(
            "EDUCATION\nBS Information Technology",
            text
        )

        self.assertIn(
            "PROFESSIONAL EXPERIENCE\nFull Stack Developer",
            text
        )

    def test_two_column_candidate(self):
        result = self.load_resume(
            "two_column_resume_sara_ahmed.docx"
        )

        candidate = parse_resume(
            result["extractedText"]
        )

        self.assertEqual(candidate["name"], "Sara Ahmed")
        self.assertEqual(candidate["experience"], 3)
        self.assertEqual(candidate["education"], "Bachelor")

        self.assertEqual(
            set(candidate["skills"]),
            {
                "Python", "JavaScript", "React",
                "Node.js", "SQL", "Git"
            }
        )

        self.assertEqual(
            candidate["projects"],
            ["E-Commerce Platform"]
        )

        self.assertEqual(
            candidate["certifications"],
            ["Python Certification"]
        )

    def test_incomplete_resume(self):
        result = self.load_resume(
            "incomplete_resume_hamza_ali.docx"
        )

        candidate = parse_resume(
            result["extractedText"]
        )

        self.assertEqual(candidate["name"], "Hamza Ali")

        self.assertEqual(
            set(candidate["skills"]),
            {"Python", "C++", "SQL", "Git"}
        )

        self.assertIsNone(candidate["experience"])
        self.assertEqual(candidate["education"], "")

        self.assertEqual(
            candidate["projects"],
            ["Student Management System"]
        )

        self.assertEqual(candidate["certifications"], [])
        self.assertEqual(candidate["additionalQualifications"], [])

        self.assertEqual(
            candidate["experienceDetails"]["source"],
            "unknown"
        )

        self.assertIn(
            "Could not determine work experience.",
            candidate["warnings"]
        )

        self.assertIn(
            "Education level could not be identified.",
            candidate["warnings"]
        )


if __name__ == "__main__":
    unittest.main()
