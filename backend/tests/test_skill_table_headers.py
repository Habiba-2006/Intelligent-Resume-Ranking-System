from backend.skill_extractor import (
    extract_explicit_skills,
    is_valid_skill_entry
)


def test_category_is_not_a_skill():
    assert not is_valid_skill_entry("Category")


def test_categories_is_not_a_skill():
    assert not is_valid_skill_entry("Categories")


def test_uppercase_category_is_not_a_skill():
    assert not is_valid_skill_entry("CATEGORY")


def test_table_headers_are_excluded():
    text = (
        "Category\n"
        "Skills\n"
        "Programming\n"
        "Python, SQL\n"
        "Frameworks\n"
        "FastAPI, Django\n"
        "Tools\n"
        "Git, Docker, PostgreSQL"
    )

    assert set(extract_explicit_skills(text)) == {
        "Python",
        "SQL",
        "FastAPI",
        "Django",
        "Git",
        "Docker",
        "PostgreSQL"
    }


def test_genuine_category_management_skill():
    assert "Category Management" in extract_explicit_skills(
        "Category Management"
    )


def test_category_prefix_is_removed():
    assert set(
        extract_explicit_skills("Category: Python, SQL")
    ) == {"Python", "SQL"}
