
import unittest

from backend.resume_parser import (
    parse_resume,
    find_skills,
    calculate_employment_experience
)


class TestResumeEdgeCases(unittest.TestCase):

    def test_01_dotnet_skill(self):
        """Recognize .NET as a technical skill."""

        skills = find_skills(
            "Experienced with .NET and ASP.NET Core"
        )

        self.assertIn(".NET", skills)


    def test_02_nextjs_skill(self):
        """Recognize Next.js without confusing it with Node.js."""

        skills = find_skills(
            "Built web applications using Next.js"
        )

        self.assertIn("Next.js", skills)
        self.assertNotIn("Node.js", skills)


    def test_03_bs_degree(self):
        """Recognize BS Computer Science as a bachelor's degree."""

        text = """
AYESHA KHAN
EDUCATION
BS Computer Science
"""

        result = parse_resume(text)

        self.assertEqual(
            result["education"],
            "Bachelor"
        )


    def test_04_year_only_experience(self):
        """Calculate experience from year-only dates."""

        text = "Software Developer | 2020 - 2023"

        result = calculate_employment_experience(text)

        self.assertIsNotNone(result)

        self.assertAlmostEqual(
            result,
            4.0,
            delta=0.05
        )


    def test_05_tech_stack_heading(self):
        """Recognize skills under TECH STACK."""

        text = """
AYESHA KHAN
TECH STACK
Python, FastAPI, PostgreSQL
"""

        result = parse_resume(text)

        self.assertIn(
            "Python",
            result["skills"]
        )

        self.assertIn(
            "FastAPI",
            result["skills"]
        )

        self.assertIn(
            "PostgreSQL",
            result["skills"]
        )


    def test_06_multiple_overlapping_jobs(self):
        """Do not double-count overlapping employment."""

        text = """
Developer A | Jan 2020 - Dec 2022
Developer B | Jan 2021 - Dec 2023
Developer C | Jan 2022 - Dec 2024
"""

        result = calculate_employment_experience(text)

        self.assertIsNotNone(result)

        self.assertAlmostEqual(
            result,
            5.0,
            delta=0.05
        )


    def test_07_missing_name(self):
        """Missing names should not be invented."""

        text = """
TECHNICAL SKILLS
Python, SQL
EDUCATION
Bachelor of Computer Science
"""

        result = parse_resume(text)

        self.assertEqual(
            result["name"],
            ""
        )

        self.assertTrue(
            any(
                "name" in warning.lower()
                for warning in result["warnings"]
            )
        )


    def test_08_cplusplus_and_csharp(self):
        """Keep C, C++, and C# distinct."""

        skills = find_skills(
            "Programming languages: C++, C#, Python"
        )

        self.assertIn("C++", skills)
        self.assertIn("C#", skills)
        self.assertNotIn("C", skills)


    def test_09_unknown_experience(self):
        """Unknown experience must remain unknown."""

        text = """
AYESHA KHAN
TECHNICAL SKILLS
Python, SQL
"""

        result = parse_resume(text)

        self.assertIsNone(
            result["experience"]
        )

        self.assertEqual(
            result["experienceDetails"]["source"],
            "unknown"
        )


    def test_10_invalid_future_job(self):
        """Future employment should not count as experience."""

        text = """
Software Developer | Jan 2099 - Present
"""

        result = calculate_employment_experience(text)

        self.assertIsNone(result)


if __name__ == "__main__":
    unittest.main()
