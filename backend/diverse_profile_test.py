
import json

from backend.resume_parser import parse_resume


test_resumes = {

    "Fresh Graduate": """
Ayesha Khan

PROFESSIONAL SUMMARY
Fresh graduate seeking an entry-level position.

TECHNICAL SKILLS
Python, SQL, Git, Microsoft Excel

EDUCATION
BS Information Technology - Graduated 2026
MS Computer Science - Currently pursuing

PROJECTS
Student Management System

CERTIFICATIONS
Python Certification
""",

    "Experienced Professional": """
Ahmed Hassan

PROFESSIONAL SUMMARY
Software engineer with 7 years of experience.

TECHNICAL SKILLS
Python, JavaScript, PostgreSQL, Docker, AWS
System Design, Data Structures, REST APIs

WORK EXPERIENCE
Junior Developer
Jan 2019 - Dec 2021

Software Engineer
Jan 2021 - Dec 2023

Senior Software Engineer
Jan 2024 - Dec 2025

EDUCATION
BS Computer Science - Graduated 2018
MS Software Engineering - Completed 2023
PhD Computer Science - Currently pursuing

PROJECTS
Enterprise Management System
Cloud Deployment Platform

CERTIFICATIONS
AWS Certified Solutions Architect
""",

    "Non-IT Professional": """
Maryam Ahmed

PROFESSIONAL SUMMARY
Marketing professional with 4 years of experience.

PROFESSIONAL SKILLS
Digital Marketing, Content Writing
Social Media Management, Communication
Market Research, Microsoft Excel
SEO, Team Management

CAREER HISTORY
Marketing Executive
Jan 2021 - Dec 2022

Marketing Manager
Jan 2023 - Dec 2024

ACADEMIC CREDENTIALS
BBA - Graduated 2020
MBA - Completed 2024

SELECTED PROJECTS
Brand Awareness Campaign
Customer Engagement Strategy

PROFESSIONAL CERTIFICATIONS
Digital Marketing Certification
"""
}


expected_results = {

    "Fresh Graduate": {
        "name": "Ayesha Khan",
        "experience": None,
        "education": "Bachelor",
        "skills": [
            "Python",
            "SQL",
            "Git",
            "Microsoft Excel"
        ]
    },

    "Experienced Professional": {
        "name": "Ahmed Hassan",
        "experience": 7.0,
        "education": "Master",
        "skills": [
            "Python",
            "JavaScript",
            "PostgreSQL",
            "Docker",
            "AWS",
            "System Design",
            "Data Structures",
            "REST API"
        ]
    },

    "Non-IT Professional": {
        "name": "Maryam Ahmed",
        "experience": 4.0,
        "education": "Master",
        "skills": [
            "Digital Marketing",
            "Content Writing",
            "Social Media Management",
            "Communication",
            "Market Research",
            "Microsoft Excel",
            "SEO",
            "Team Management"
        ]
    }
}


passed = 0
failed = 0

for profile, text in test_resumes.items():

    print("\n" + "=" * 65)
    print("PROFILE:", profile)
    print("=" * 65)

    result = parse_resume(text)

    print(json.dumps(result, indent=4))

    expected = expected_results[profile]

    checks = {
        "Candidate name":
            result["name"] == expected["name"],

        "Experience":
            result["experience"] == expected["experience"],

        "Education":
            result["education"] == expected["education"],

        "Skills":
            set(result["skills"]) == set(expected["skills"])
    }

    print("\nVERIFICATION:")

    for check, success in checks.items():

        if success:
            print(f"{check}: PASS")
            passed += 1

        else:
            print(f"{check}: FAIL")
            failed += 1

    if not checks["Skills"]:

        missing = (
            set(expected["skills"])
            - set(result["skills"])
        )

        unexpected = (
            set(result["skills"])
            - set(expected["skills"])
        )

        print("Missing skills:", sorted(missing))
        print("Unexpected skills:", sorted(unexpected))


total = passed + failed

print("\n" + "=" * 65)
print("FINAL DIVERSE PROFILE TEST RESULTS")
print("=" * 65)
print(f"Total checks: {total}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")
print(f"Pass rate: {passed / total * 100:.2f}%")
print("=" * 65)

raise SystemExit(1 if failed else 0)
