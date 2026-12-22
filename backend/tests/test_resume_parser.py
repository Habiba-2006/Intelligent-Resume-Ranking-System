
import unittest

from backend.resume_parser import (
    parse_resume,
    find_skills,
    calculate_employment_experience,
    extract_claimed_experience,
)


class TestResumeParser(unittest.TestCase):

    def test_01_name_extraction(self):
        text = """
AYESHA KHAN
Python Backend Developer
TECHNICAL SKILLS
Python, SQL
"""
        result = parse_resume(text)
        self.assertEqual(result["name"], "Ayesha Khan")

    def test_02_skill_recognition(self):
        text = "Python, SQL, JavaScript, FastAPI"
        skills = find_skills(text)

        self.assertIn("Python", skills)
        self.assertIn("SQL", skills)
        self.assertIn("JavaScript", skills)
        self.assertIn("FastAPI", skills)

    def test_03_cpp_not_confused_with_c(self):
        skills = find_skills("C++")

        self.assertIn("C++", skills)
        self.assertNotIn("C", skills)

    def test_04_csharp_not_confused_with_c(self):
        skills = find_skills("C#")

        self.assertIn("C#", skills)
        self.assertNotIn("C", skills)

    def test_05_case_insensitive_skills(self):
        skills = find_skills("python, FASTAPI, sql")

        self.assertIn("Python", skills)
        self.assertIn("FastAPI", skills)
        self.assertIn("SQL", skills)

    def test_06_avoid_skill_substrings(self):
        skills = find_skills("JavaScript")

        self.assertIn("JavaScript", skills)
        self.assertNotIn("Java", skills)

    def test_07_experience_claim(self):
        text = "Developer with 3 years of experience."

        result = extract_claimed_experience(text)

        self.assertEqual(result, 3.0)

    def test_08_experience_from_dates(self):
        text = "Developer | Jan 2020 - Dec 2022"

        result = calculate_employment_experience(text)

        self.assertIsNotNone(result)
        self.assertAlmostEqual(result, 3.0, delta=0.05)

    def test_09_overlapping_employment(self):
        text = """
Developer A | Jan 2020 - Dec 2022
Developer B | Jan 2021 - Dec 2023
"""
        result = calculate_employment_experience(text)

        self.assertIsNotNone(result)
        self.assertAlmostEqual(result, 4.0, delta=0.05)

    def test_10_future_employment_not_counted(self):
        text = "Developer | Jan 2099 - Present"

        result = calculate_employment_experience(text)

        self.assertIsNone(result)

    def test_11_bachelor_degree(self):
        text = """
AYESHA KHAN
EDUCATION
Bachelor of Science in Computer Science
"""
        result = parse_resume(text)

        self.assertEqual(result["education"], "Bachelor")

    def test_12_master_degree(self):
        text = """
AYESHA KHAN
EDUCATION
Master of Science in Computer Science
"""
        result = parse_resume(text)

        self.assertEqual(result["education"], "Master")

    def test_13_phd_degree(self):
        text = """
AYESHA KHAN
EDUCATION
PhD in Computer Science
"""
        result = parse_resume(text)

        self.assertEqual(result["education"], "PhD")

    def test_14_project_extraction(self):
        text = """
AYESHA KHAN
PROJECTS
REST API: Developed a backend application.
Database Application: Built an inventory system.
"""
        result = parse_resume(text)

        self.assertEqual(
            result["projects"],
            ["REST API", "Database Application"]
        )

    def test_15_certification_extraction(self):
        text = """
AYESHA KHAN
CERTIFICATIONS
Python Certification - Sample Academy (2024)
"""
        result = parse_resume(text)

        self.assertEqual(
            result["certifications"],
            ["Python Certification"]
        )

    def test_16_footer_not_qualification(self):
        text = """
AYESHA KHAN
ADDITIONAL QUALIFICATIONS
API Testing with Postman
Fictional resume created for software testing.
"""
        result = parse_resume(text)

        self.assertEqual(
            result["additionalQualifications"],
            ["API Testing with Postman"]
        )

    def test_17_missing_experience_is_unknown(self):
        text = """
AYESHA KHAN
TECHNICAL SKILLS
Python
"""
        result = parse_resume(text)

        self.assertIsNone(result["experience"])
        self.assertEqual(
            result["experienceDetails"]["source"],
            "unknown"
        )

    def test_18_empty_resume_rejected(self):
        with self.assertRaises(ValueError):
            parse_resume("")

    def test_19_missing_education_warning(self):
        text = """
AYESHA KHAN
TECHNICAL SKILLS
Python
"""
        result = parse_resume(text)

        self.assertTrue(
            any(
                "Education level" in warning
                for warning in result["warnings"]
            )
        )

    def test_20_experience_discrepancy(self):
        text = """
AYESHA KHAN
PROFESSIONAL SUMMARY
Developer with 1 year of experience.
PROFESSIONAL EXPERIENCE
Developer | Jan 2020 - Dec 2023
"""
        result = parse_resume(text)

        self.assertTrue(
            any(
                "differs" in warning
                for warning in result["warnings"]
            )
        )


if __name__ == "__main__":
    unittest.main()
