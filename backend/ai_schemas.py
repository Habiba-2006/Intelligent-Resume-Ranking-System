from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator
)


# Base schema for AI-generated information
class AIBaseSchema(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        strict=True,
        allow_inf_nan=False
    )


# Resume extraction schema
class AIResumeData(AIBaseSchema):

    name: str = Field(
        max_length=200
    )

    skills: list[str]

    experience: float | None = Field(
        ge=0,
        le=80
    )

    education: str = Field(
        max_length=300
    )

    projects: list[str]

    certifications: list[str]

    additionalQualifications: list[str]

    @field_validator("name", "education")
    @classmethod
    def clean_text(cls, value: str):

        return value.strip()

    @field_validator(
        "skills",
        "projects",
        "certifications",
        "additionalQualifications"
    )
    @classmethod
    def clean_list(cls, values: list[str]):

        cleaned_values = []
        seen = set()

        for value in values:

            value = value.strip()

            if not value:
                continue

            normalized = value.casefold()

            if normalized not in seen:

                seen.add(normalized)
                cleaned_values.append(value)

        return cleaned_values


# Job description extraction schema
class AIJobData(AIBaseSchema):

    title: str = Field(
        max_length=200
    )

    requiredSkills: list[str]

    requiredExperience: float | None = Field(
        ge=0,
        le=80
    )

    requiredEducation: str = Field(
        max_length=300
    )

    preferredProjects: list[str]

    preferredCertifications: list[str]

    additionalRequirements: list[str]

    @field_validator(
        "title",
        "requiredEducation"
    )
    @classmethod
    def clean_text(cls, value: str):

        return value.strip()

    @field_validator(
        "requiredSkills",
        "preferredProjects",
        "preferredCertifications",
        "additionalRequirements"
    )
    @classmethod
    def clean_list(cls, values: list[str]):

        cleaned_values = []
        seen = set()

        for value in values:

            value = value.strip()

            if not value:
                continue

            normalized = value.casefold()

            if normalized not in seen:

                seen.add(normalized)
                cleaned_values.append(value)

        return cleaned_values


# Generate JSON schemas for Ollama
def get_resume_schema():

    return AIResumeData.model_json_schema()


def get_job_schema():

    return AIJobData.model_json_schema()


# Standalone schema test
if __name__ == "__main__":

    import json

    print("=" * 50)
    print("Resume AI Schema")
    print("=" * 50)

    print(
        json.dumps(
            get_resume_schema(),
            indent=4
        )
    )

    print("\n" + "=" * 50)
    print("Job Description AI Schema")
    print("=" * 50)

    print(
        json.dumps(
            get_job_schema(),
            indent=4
        )
    )

    print("\nAI schemas generated successfully!")