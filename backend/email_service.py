
import os
import ssl
import smtplib

from pathlib import Path
from email.message import EmailMessage

from dotenv import load_dotenv


# ============================================
# EMAIL CONFIGURATION
# ============================================

load_dotenv(
    Path(__file__).resolve().parent / ".env"
)

SMTP_HOST = os.getenv(
    "SMTP_HOST", "smtp.gmail.com"
)

SMTP_PORT = int(
    os.getenv("SMTP_PORT", "587")
)

SMTP_EMAIL = os.getenv("SMTP_EMAIL")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")

APP_NAME = "ResumeRank"


# ============================================
# EMAIL SERVICE ERROR
# ============================================

class EmailServiceError(Exception):
    pass


# ============================================
# CHECK EMAIL CONFIGURATION
# ============================================

def email_service_configured() -> bool:

    return bool(
        SMTP_HOST
        and SMTP_PORT > 0
        and SMTP_EMAIL
        and SMTP_PASSWORD
    )


# ============================================
# SEND EMAIL
# ============================================

def send_email(
    to_email: str,
    subject: str,
    body: str,
    html_body: str | None = None
) -> None:

    if not email_service_configured():

        raise EmailServiceError(
            "Email service is not configured."
        )

    message = EmailMessage()

    message["From"] = (
        f"{APP_NAME} <{SMTP_EMAIL}>"
    )

    message["To"] = to_email
    message["Subject"] = subject

    message.set_content(body)

    if html_body:

        message.add_alternative(
            html_body,
            subtype="html"
        )

    context = ssl.create_default_context()

    try:

        with smtplib.SMTP(
            SMTP_HOST,
            SMTP_PORT,
            timeout=20
        ) as server:

            server.ehlo()

            server.starttls(
                context=context
            )

            server.ehlo()

            server.login(
                SMTP_EMAIL,
                SMTP_PASSWORD
            )

            server.send_message(message)

    except (smtplib.SMTPException, OSError) as exc:

        raise EmailServiceError(
            "Unable to send email. "
            "Please try again later."
        ) from exc
