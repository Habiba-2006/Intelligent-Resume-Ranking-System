
import unittest
from pathlib import Path

from backend.resume_extractor import extract_resume_text
from backend.resume_parser import parse_resume


TEST_RESUMES = Path(__file__).resolve().parent / "test_resumes"


class TestPDFExtractor(unittest.TestCase):

    def parse_pdf(self, filename):
        pdf_path = TEST_RESUMES / filename

        self.assertTrue(
            pdf_path.exists(),
            f"Missing PDF test fixture: {pdf_path}"
        )

        result = extract_resume_text(
            filename,
            pdf_path.read_bytes()
        )

        self.assertEqual(result["fileType"], ".pdf")

        return parse_resume(result["extractedText"])

    def test_interleaved_two_column_pdf(self):
        candidate = self.parse_pdf(
            "interleaved_resume_zain.pdf"
        )

        self.assertEqual(candidate["name"], "Zain Malik")
        self.assertEqual(candidate["experience"], 2)
        self.assertEqual(candidate["education"], "Bachelor")
        self.assertEqual(len(candidate["skills"]), 6)

        self.assertEqual(
            candidate["projects"],
            ["Task Management System"]
        )

        self.assertEqual(
            candidate["certifications"],
            ["Python Certification"]
        )

        self.assertEqual(
            candidate["warnings"],
            ['Bachelor completion status is unverified. Recruiter verification is recommended.']
        )

    def test_standard_two_column_pdf(self):
        candidate = self.parse_pdf(
            "two_column_resume_fatima_noor.pdf"
        )

        self.assertEqual(candidate["name"], "Fatima Noor")
        self.assertEqual(candidate["experience"], 3)
        self.assertEqual(candidate["education"], "Bachelor")
        self.assertEqual(len(candidate["skills"]), 6)
        self.assertEqual(len(candidate["projects"]), 1)
        self.assertEqual(len(candidate["certifications"]), 1)
        self.assertEqual(
            candidate["warnings"],
            ['Bachelor completion status is unverified. Recruiter verification is recommended.']
        )

    def test_single_column_pdf_projects(self):
        candidate = self.parse_pdf(
            "sample_single_column_resume.pdf"
        )

        self.assertEqual(candidate["name"], "Zain Malik")
        self.assertEqual(candidate["experience"], 2)
        self.assertEqual(candidate["education"], "Bachelor")
        self.assertEqual(len(candidate["skills"]), 15)

        self.assertEqual(
            set(candidate["skills"]),
            {
                "Python",
                "JavaScript",
                "SQL",
                "C++",
                "React",
                "FastAPI",
                "Node.js",
                "Git",
                "Docker",
                "PostgreSQL",
                "VS Code",
                "Data Structures",
                "Algorithms",
                "REST API",
                "Object-Oriented Programming"
            }
        )

        self.assertEqual(
            candidate["projects"],
            [
                "Task Management System | Python, FastAPI, React, PostgreSQL",
                "Resume Screening Tool | Python, C++"
            ]
        )

        self.assertEqual(
            candidate["certifications"],
            [
                "Python Programming Certificate | 2024",
                "Introduction to Databases | 2023"
            ]
        )

        self.assertEqual(
            candidate["warnings"],
            ['Bachelor completion is inferred from past education dates. Recruiter verification is recommended.']
        )


if __name__ == "__main__":
    unittest.main()
