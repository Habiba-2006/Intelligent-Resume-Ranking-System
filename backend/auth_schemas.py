
from datetime import datetime

from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator
)


# ============================================
# BASE AUTHENTICATION SCHEMA
# ============================================

class AuthSchema(BaseModel):

    model_config = ConfigDict(
        extra="forbid"
    )


# ============================================
# RECRUITER REGISTRATION
# ============================================

class RecruiterRegister(AuthSchema):

    full_name: str = Field(
        min_length=2,
        max_length=100
    )

    email: EmailStr = Field(
        max_length=254
    )

    password: str = Field(
        min_length=8,
        max_length=128,
        repr=False
    )

    company: str | None = Field(
        default=None,
        max_length=150
    )

    designation: str | None = Field(
        default=None,
        max_length=100
    )

    industry: str | None = Field(
        default=None,
        max_length=100
    )

    country: str | None = Field(
        default=None,
        max_length=100
    )

    @field_validator(
        "full_name",
        mode="before"
    )
    @classmethod
    def normalize_name(cls, value):

        if isinstance(value, str):
            return " ".join(value.split())

        return value

    @field_validator(
        "email",
        mode="before"
    )
    @classmethod
    def normalize_email(cls, value):

        if isinstance(value, str):
            return value.strip().lower()

        return value

    @field_validator(
        "company",
        "designation",
        "industry",
        "country",
        mode="before"
    )
    @classmethod
    def normalize_optional_fields(
        cls, value
    ):

        if isinstance(value, str):

            value = " ".join(value.split())

            return value or None

        return value

    @field_validator("password")
    @classmethod
    def validate_password(cls, value):

        if not value.strip():
            raise ValueError(
                "Password cannot contain only whitespace."
            )

        return value


# ============================================
# RECRUITER LOGIN
# ============================================

class RecruiterLogin(AuthSchema):

    email: EmailStr = Field(
        max_length=254
    )

    password: str = Field(
        min_length=1,
        max_length=128,
        repr=False
    )

    remember_me: bool = False

    @field_validator(
        "email",
        mode="before"
    )
    @classmethod
    def normalize_email(cls, value):

        if isinstance(value, str):
            return value.strip().lower()

        return value


# ============================================
# REGISTRATION RESPONSE
# ============================================

class RegistrationResponse(BaseModel):

    message: str

    email: EmailStr

    requires_verification: bool = True


# ============================================
# LOGIN TOKEN RESPONSE
# ============================================

class TokenResponse(BaseModel):

    access_token: str

    token_type: Literal["bearer"] = "bearer"

    expires_at: datetime


# ============================================
# PUBLIC RECRUITER PROFILE
# ============================================

class RecruiterResponse(BaseModel):

    id: int

    full_name: str

    email: EmailStr

    company: str | None = None

    designation: str | None = None

    industry: str | None = None

    country: str | None = None

    is_active: bool

    is_verified: bool

    google_linked: bool = False


# ============================================
# GENERIC MESSAGE RESPONSE
# ============================================

class MessageResponse(BaseModel):

    message: str
