
from backend.resume_parser import extract_sections


test_cases = [
    {
        "name": "Traditional section headings",
        "text": """
Zain Malik
Technical Skills
Python, SQL
Education
Bachelor of IT
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python, SQL",
            "education": "Bachelor of IT"
        }
    },
    {
        "name": "Inline section headings",
        "text": """
Zain Malik
Skills: Python, SQL
Education: Bachelor of IT
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python, SQL",
            "education": "Bachelor of IT"
        }
    },
    {
        "name": "Alternative section headings",
        "text": """
Zain Malik
Technical Proficiencies: Python
Career History: Software Developer
Academic Credentials: Bachelor of IT
Selected Projects: Ranking System
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python",
            "experience": "Software Developer",
            "education": "Bachelor of IT",
            "projects": "Ranking System"
        }
    },
    {
        "name": "Uppercase headings",
        "text": """
Zain Malik
TECHNICAL SKILLS
Python
WORK EXPERIENCE
Software Developer
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python",
            "experience": "Software Developer"
        }
    },
    {
        "name": "Numbered headings",
        "text": """
Zain Malik
1. Technical Skills
Python
2. Education
Bachelor of IT
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python",
            "education": "Bachelor of IT"
        }
    },
    {
        "name": "Bulleted headings",
        "text": """
Zain Malik
\u2022 Technical Skills
Python
\u2022 Education
Bachelor of IT
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python",
            "education": "Bachelor of IT"
        }
    },
    {
        "name": "Dash-separated headings",
        "text": """
Zain Malik
Skills \u2014 Python, SQL
Education - Bachelor of IT
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python, SQL",
            "education": "Bachelor of IT"
        }
    },
    {
        "name": "Repeated skills sections",
        "text": """
Zain Malik
Technical Skills
Python, SQL
Soft Skills
Communication, Leadership
""",
        "expected": {
            "header": "Zain Malik",
            "skills": (
                "Python, SQL\n"
                "Communication, Leadership"
            )
        }
    },
    {
        "name": "Preserve categorized skill lists",
        "text": """
Zain Malik
Technical Skills
Programming: Python, Java
Databases: PostgreSQL
Tools: Git, Docker
Concepts: Data Structures
""",
        "expected": {
            "header": "Zain Malik",
            "skills": (
                "Programming: Python, Java\n"
                "Databases: PostgreSQL\n"
                "Tools: Git, Docker\n"
                "Concepts: Data Structures"
            )
        }
    },
    {
        "name": "Ignore references and hobbies",
        "text": """
Zain Malik
Skills
Python
References
Ahmed Khan
Hobbies
Reading
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python",
            "ignored": "Ahmed Khan\nReading"
        }
    },
    {
        "name": "Preserve certifications and achievements",
        "text": """
Zain Malik
Professional Certificates
AWS Cloud Practitioner
Achievements
University Programming Competition
""",
        "expected": {
            "header": "Zain Malik",
            "certifications": "AWS Cloud Practitioner",
            "additional": "University Programming Competition"
        }
    },
    {
        "name": "Ignore page footers",
        "text": """
Zain Malik
Technical Skills
Python
Page 1 of 2
SQL
Page 2 of 2
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python\nSQL"
        }
    },
    {
        "name": "Resume without recognized headings",
        "text": """
Zain Malik
Software Developer
Python and SQL
""",
        "expected": {
            "header": (
                "Zain Malik\n"
                "Software Developer\n"
                "Python and SQL"
            )
        }
    },
    {
        "name": "Decorative headings",
        "text": """
Zain Malik
## Technical Skills
Python
=== Education ===
Bachelor of IT
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python",
            "education": "Bachelor of IT"
        }
    },
    {
        "name": "Extra whitespace",
        "text": """
Zain Malik
Technical     Skills
Python
Academic     Background
Bachelor of IT
""",
        "expected": {
            "header": "Zain Malik",
            "skills": "Python",
            "education": "Bachelor of IT"
        }
    },
    {
        "name": "Empty document",
        "text": "",
        "expected": {
            "header": ""
        }
    },
    {
        "name": "Preserve project descriptions",
        "text": """
Zain Malik
Projects
Resume Ranking System: Built using Python
ScholarSphere: Scholarship discovery platform
""",
        "expected": {
            "header": "Zain Malik",
            "projects": (
                "Resume Ranking System: Built using Python\n"
                "ScholarSphere: Scholarship discovery platform"
            )
        }
    },
    {
        "name": "Heading words inside ordinary sentences",
        "text": """
Zain Malik
Professional Summary
My experience includes Python development.
My education helped me develop technical skills.
""",
        "expected": {
            "header": "Zain Malik",
            "summary": (
                "My experience includes Python development.\n"
                "My education helped me develop technical skills."
            )
        }
    },
    {
        "name": "Experience claim inside summary",
        "text": """
Zain Malik
Professional Summary
Experience: 3 years
Python developer
""",
        "expected": {
            "header": "Zain Malik",
            "summary": "Experience: 3 years\nPython developer"
        }
    },
    {
        "name": "Contact details before skills",
        "text": """
Zain Malik
Contact Information
zain@example.com
Technical Skills
Python
""",
        "expected": {
            "header": "Zain Malik",
            "ignored": "zain@example.com",
            "skills": "Python"
        }
    }
]


passed = 0
failed = 0

print("=" * 65)
print("RESUME SECTION DETECTION TEST")
print("=" * 65)

for index, test in enumerate(test_cases, start=1):

    actual = extract_sections(test["text"])
    expected = test["expected"]

    print(f"\nTest {index}: {test['name']}")

    if actual == expected:

        print("PASS")
        passed += 1

    else:

        print("FAIL")
        failed += 1

        print("Expected:", expected)
        print("Actual:", actual)

        missing = expected.keys() - actual.keys()
        unexpected = actual.keys() - expected.keys()

        if missing:
            print("Missing sections:", sorted(missing))

        if unexpected:
            print("Unexpected sections:", sorted(unexpected))

        for key in expected.keys() & actual.keys():

            if expected[key] != actual[key]:

                print(f"Incorrect section: {key}")
                print("Expected:", repr(expected[key]))
                print("Actual:", repr(actual[key]))

    print("-" * 65)


total = len(test_cases)

print("\nFINAL TEST RESULTS")
print("=" * 65)
print(f"Total tests: {total}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")
print(f"Pass rate: {passed / total * 100:.2f}%")
print("=" * 65)

raise SystemExit(1 if failed else 0)
