
import json

from backend.job_description_parser import (
    parse_job_description
)


TEST_CASES = [

    {
        "name": "Standard technical job",
        "text": """
Python Developer

REQUIRED SKILLS
Python, FastAPI, PostgreSQL

MINIMUM EXPERIENCE
2 years

REQUIRED EDUCATION
Bachelor's degree
""",
        "expected": {
            "title": "Python Developer",
            "requiredSkills": [
                "Python", "FastAPI", "PostgreSQL"
            ],
            "requiredExperience": 2.0,
            "requiredEducation": "Bachelor"
        }
    },

    {
        "name": "Experience range",
        "text": """
Software Engineer

REQUIREMENTS
Python and SQL
3-5 years of professional experience
Bachelor's degree
""",
        "expected": {
            "requiredExperience": 3.0
        }
    },

    {
        "name": "Experience in months",
        "text": """
Software Intern

REQUIRED EXPERIENCE
6 months
""",
        "expected": {
            "requiredExperience": 0.5
        }
    },

    {
        "name": "Explicit zero experience",
        "text": """
Graduate Trainee

REQUIREMENTS
No prior experience required
""",
        "expected": {
            "requiredExperience": 0.0
        }
    },

    {
        "name": "Missing experience",
        "text": """
Frontend Developer

REQUIRED SKILLS
React, JavaScript, CSS
""",
        "expected": {
            "requiredExperience": None
        }
    },

    {
        "name": "Preferred experience excluded",
        "text": """
Junior Developer

REQUIREMENTS
Python

PREFERRED QUALIFICATIONS
3 years of experience preferred
""",
        "expected": {
            "requiredExperience": None
        }
    },

    {
        "name": "Preferred skills separated",
        "text": """
Backend Developer

REQUIRED SKILLS
Python, SQL

PREFERRED SKILLS
Docker, AWS
""",
        "expected": {
            "requiredSkills": ["Python", "SQL"]
        },
        "preferredSkills": ["Docker", "AWS"]
    },

    {
        "name": "Company information excluded",
        "text": """
Python Developer

REQUIRED SKILLS
Python

ABOUT THE COMPANY
We use React, Docker and Kubernetes.
""",
        "expected": {
            "requiredSkills": ["Python"]
        }
    },

    {
        "name": "Responsibilities excluded",
        "text": """
Software Developer

REQUIRED SKILLS
Python, Git

RESPONSIBILITIES
Maintain Java and React applications.
""",
        "expected": {
            "requiredSkills": ["Python", "Git"]
        }
    },

    {
        "name": "Skill alias normalization",
        "text": """
Full Stack Developer

REQUIRED SKILLS
JS, JavaScript, Postgres, PostgreSQL, ReactJS
""",
        "expected": {
            "requiredSkills": [
                "JavaScript", "PostgreSQL", "React"
            ]
        }
    },

    {
        "name": "Alternative skills",
        "text": """
Software Developer

REQUIREMENTS
Python or Java
""",
        "expected": {
            "requiredSkills": []
        },
        "warningContains": "Alternative skill"
    },

    {
        "name": "Alternative education",
        "text": """
Research Assistant

REQUIRED EDUCATION
Bachelor's or Master's degree
""",
        "expected": {
            "requiredEducation": "Bachelor"
        }
    },

    {
        "name": "Preferred education excluded",
        "text": """
Data Analyst

REQUIREMENTS
Bachelor's degree

PREFERRED QUALIFICATIONS
Master's degree preferred
""",
        "expected": {
            "requiredEducation": "Bachelor"
        }
    },

    {
        "name": "Dynamic unknown skills",
        "text": """
Backend Engineer

REQUIRED SKILLS
Python, Celery, RabbitMQ, Redis
""",
        "expected": {
            "requiredSkills": [
                "Python", "Celery", "RabbitMQ", "Redis"
            ]
        }
    },

    {
        "name": "Non-IT job description",
        "text": """
Marketing Manager

REQUIRED SKILLS
Digital Marketing, SEO, Content Writing,
Market Research, Microsoft Excel

REQUIRED EXPERIENCE
4 years

REQUIRED EDUCATION
MBA
""",
        "expected": {
            "requiredSkills": [
                "Digital Marketing",
                "SEO",
                "Content Writing",
                "Market Research",
                "Microsoft Excel"
            ],
            "requiredExperience": 4.0,
            "requiredEducation": "Master"
        }
    },

    {
        "name": "Semantic additional requirements",
        "text": """
Team Coordinator

ADDITIONAL REQUIREMENTS
Strong communication skills
Ability to work in a team
""",
        "expected": {
            "additionalRequirements": [
                "Communication", "Teamwork"
            ]
        }
    },

    {
        "name": "Preferred projects and certifications",
        "text": """
Backend Developer

PREFERRED PROJECTS
REST API Development

PREFERRED CERTIFICATIONS
AWS Certification
""",
        "expected": {
            "preferredProjects": [
                "REST API Development"
            ],
            "preferredCertifications": [
                "AWS Certification"
            ]
        }
    },

    {
        "name": "Sensitive requirements excluded",
        "text": """
Office Assistant

REQUIRED SKILLS
Microsoft Excel

ADDITIONAL REQUIREMENTS
Female candidates only
Age below 25
Communication
""",
        "expected": {
            "additionalRequirements": [
                "Communication"
            ]
        }
    },

    {
        "name": "Inline section headings",
        "text": """
Job Title: Python Developer
Required Skills: Python, SQL
Required Experience: 2 years
Required Education: Bachelor
""",
        "expected": {
            "title": "Python Developer",
            "requiredSkills": ["Python", "SQL"],
            "requiredExperience": 2.0,
            "requiredEducation": "Bachelor"
        }
    },

    {
        "name": "Mixed mandatory and optional skills",
        "text": """
Backend Developer

REQUIREMENTS
Python required, Docker preferred
""",
        "expected": {
            "requiredSkills": ["Python"]
        },
        "preferredSkills": ["Docker"]
    },

    {
        "name": "Unstructured job description",
        "text": """
Python Developer

Candidates must have Python and SQL skills.
At least 2 years of professional experience required.
Bachelor's degree required.
Docker is a plus.
""",
        "expected": {
            "requiredSkills": ["Python", "SQL"],
            "requiredExperience": 2.0,
            "requiredEducation": "Bachelor"
        },
        "preferredSkills": ["Docker"]
    },

    {
        "name": "Negated requirement",
        "text": """
Software Developer

REQUIREMENTS
Python required
Docker is not necessary
""",
        "expected": {
            "requiredSkills": ["Python"]
        }
    },

    {
        "name": "Skill-specific experience",
        "text": """
Software Engineer

REQUIREMENTS
5 years of professional experience
2 years of experience with Python
""",
        "expected": {
            "requiredExperience": 5.0
        }
    },

    {
        "name": "Unrelated duration excluded",
        "text": """
Software Intern

REQUIREMENTS
Available for a 6 months internship
Python
""",
        "expected": {
            "requiredExperience": None
        }
    },

    {
        "name": "Mandatory review enabled",
        "text": """
Python Developer

REQUIRED SKILLS
Python
""",
        "expected": {},
        "requiresReview": True
    },

    {
        "name": "Negative education requirement",
        "text": """
Junior Developer

REQUIREMENTS
No Bachelor's degree required
Python
""",
        "expected": {
            "requiredEducation": "",
            "requiredSkills": ["Python"]
        }
    },

    {
        "name": "No skill-specific experience required",
        "text": """
Backend Developer

REQUIREMENTS
No experience with Docker required
Python required
""",
        "expected": {
            "requiredExperience": None,
            "requiredSkills": ["Python"]
        }
    }
]


def equivalent(actual, expected):

    if isinstance(expected, list):

        if not isinstance(actual, list):
            return False

        return {
            str(item).casefold()
            for item in actual
        } == {
            str(item).casefold()
            for item in expected
        }

    return actual == expected


passed = 0
failed = 0
failed_cases = []


for index, case in enumerate(TEST_CASES, 1):

    print("\n" + "=" * 65)
    print(f"TEST {index}: {case['name']}")
    print("=" * 65)

    result = parse_job_description(
        case["text"]
    )

    job = result["job"]

    errors = []

    for field, expected in case["expected"].items():

        actual = job.get(field)

        if not equivalent(actual, expected):

            errors.append({
                "field": field,
                "expected": expected,
                "actual": actual
            })

    for field in [
        "preferredSkills",
        "requiresReview"
    ]:

        if field in case:

            if not equivalent(
                result.get(field),
                case[field]
            ):

                errors.append({
                    "field": field,
                    "expected": case[field],
                    "actual": result.get(field)
                })

    if "warningContains" in case:

        if not any(
            case["warningContains"].casefold()
            in warning.casefold()
            for warning in result["warnings"]
        ):

            errors.append({
                "field": "warnings",
                "expected": case["warningContains"],
                "actual": result["warnings"]
            })

    if errors:

        failed += 1

        failed_cases.append({
            "test": case["name"],
            "errors": errors
        })

        print("RESULT: FAIL")

        print(
            json.dumps(errors, indent=4)
        )

    else:

        passed += 1

        print("RESULT: PASS")


# Empty input validation

print("\n" + "=" * 65)
print("TEST 28: Empty input validation")
print("=" * 65)

try:

    parse_job_description("   ")

except ValueError:

    passed += 1

    print("RESULT: PASS")

else:

    failed += 1

    failed_cases.append({
        "test": "Empty input validation",
        "errors": [
            "Expected ValueError"
        ]
    })

    print("RESULT: FAIL")


total = passed + failed

print("\n" + "=" * 65)
print("FINAL JOB DESCRIPTION PARSER TEST RESULTS")
print("=" * 65)

print(f"Total tests: {total}")
print(f"Passed: {passed}")
print(f"Failed: {failed}")
print(f"Pass rate: {passed / total * 100:.2f}%")

if failed_cases:

    print("\nFAILED TEST SUMMARY:")

    print(
        json.dumps(
            failed_cases,
            indent=4
        )
    )

print("=" * 65)

raise SystemExit(1 if failed else 0)
